import { useEffect } from 'react'

const revealTargetSelector = [
  '.arcade-shell > main > section:not(.arcade-hero) .section-heading',
  '.arcade-shell > main > section:not(.arcade-hero) .photo-card:not(.content-carousel__slide)',
  '.arcade-shell > main > section:not(.arcade-hero) .detail-surface',
  '.arcade-shell > main > section:not(.arcade-hero) .quiet-panel',
  '.arcade-shell > main > section:not(.arcade-hero) .platform-chip',
  '.arcade-shell > main > section:not(.arcade-hero) .control-surface',
  '.arcade-shell > main > section:not(.arcade-hero) .content-carousel__controls',
  '.arcade-shell > main > section:not(.arcade-hero) .content-actions',
  '.arcade-shell > main > section:not(.arcade-hero) .inset-photo',
].join(', ')

// Surfaces inside these containers are not revealed individually. A collapsed
// disclosure has no rendered area, so an observer would never report it and it
// would stay hidden after opening; a workflow step list is a single row of small
// chips that already arrives with its card, so animating each one is noise.
const unrevealedAncestorSelector = '.disclosure__panel, .workflow-steps'
const revealPendingClass = 'reveal-pending'
const revealInClass = 'reveal-in'
const revealFocusVisibleClass = 'reveal-focus-visible'
const revealFromAttr = 'revealFrom'
const revealRootMargin = '18% 0px 18% 0px'
const revealThreshold = 0

function revealDirection(rect: DOMRect | DOMRectReadOnly) {
  return rect.top < 0 ? 'top' : 'bottom'
}

function individuallyRevealed(element: Element) {
  return element.closest(unrevealedAncestorSelector) === null
}

function matchingTargets(node: Node) {
  if (!(node instanceof Element)) return []

  const targets: HTMLElement[] = []
  if (node.matches(revealTargetSelector) && individuallyRevealed(node)) {
    targets.push(node as HTMLElement)
  }
  targets.push(
    ...[...node.querySelectorAll<HTMLElement>(revealTargetSelector)].filter(
      individuallyRevealed,
    ),
  )
  return targets
}

// Content remains visible when JavaScript or IntersectionObserver is
// unavailable. With motion enabled, each meaningful content surface receives
// one complete reveal as it enters from either scroll direction, then stays
// visible for Page Up, Page Down, keyboard focus, and reverse scrolling.
export function useSectionReveals() {
  useEffect(() => {
    if (
      !('IntersectionObserver' in window) ||
      (
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      )
    ) {
      return
    }

    const tracked = new Set<HTMLElement>()
    const focusReleaseFrames = new Map<HTMLElement, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue

          const target = entry.target as HTMLElement
          target.dataset[revealFromAttr] = revealDirection(entry.boundingClientRect)
          target.classList.add(revealInClass)
          observer.unobserve(target)
        }
      },
      { rootMargin: revealRootMargin, threshold: revealThreshold },
    )

    const register = (target: HTMLElement) => {
      if (tracked.has(target)) return

      const rect = target.getBoundingClientRect()
      const visible = rect.top < window.innerHeight && rect.bottom > 0
      const section = target.closest('section')
      const siblingIndex = section
        ? matchingTargets(section).indexOf(target)
        : 0

      target.dataset[revealFromAttr] = revealDirection(rect)
      // The stagger step itself lives in the stylesheet with the rest of the
      // motion scale; only the multiplier is computed here.
      target.style.setProperty(
        '--reveal-delay',
        `calc(var(--reveal-stagger) * ${Math.min(Math.max(siblingIndex, 0) % 4, 3)})`,
      )
      target.classList.add(revealPendingClass)
      tracked.add(target)

      if (visible) {
        target.classList.add(revealInClass)
        return
      }

      observer.observe(target)
    }

    matchingTargets(document.documentElement).forEach(register)

    const mutationObserver = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          matchingTargets(node).forEach(register)
        }
      }
    })
    const main = document.querySelector('.arcade-shell > main')
    if (main) {
      mutationObserver.observe(main, { childList: true, subtree: true })
    }
    const revealFocusedTarget = (event: Event) => {
      if (!(event.target instanceof Element)) return

      let ancestor: Element | null = event.target
      while (ancestor && main?.contains(ancestor)) {
        if (ancestor.matches(revealTargetSelector)) {
          const target = ancestor as HTMLElement
          register(target)
          target.dataset[revealFromAttr] = revealDirection(
            target.getBoundingClientRect(),
          )
          target.classList.add(revealFocusVisibleClass)
          target.classList.remove(revealPendingClass)
          target.classList.add(revealInClass)
          observer.unobserve(target)
          void target.offsetWidth

          const existingFrame = focusReleaseFrames.get(target)
          if (existingFrame !== undefined) {
            window.cancelAnimationFrame(existingFrame)
          }
          const releaseFrame = window.requestAnimationFrame(() => {
            target.classList.remove(revealFocusVisibleClass)
            focusReleaseFrames.delete(target)
          })
          focusReleaseFrames.set(target, releaseFrame)
        }
        ancestor = ancestor.parentElement
      }
    }
    main?.addEventListener('focusin', revealFocusedTarget)

    return () => {
      main?.removeEventListener('focusin', revealFocusedTarget)
      mutationObserver.disconnect()
      observer.disconnect()

      for (const frameId of focusReleaseFrames.values()) {
        window.cancelAnimationFrame(frameId)
      }
      for (const target of tracked) {
        target.classList.remove(
          revealPendingClass,
          revealInClass,
          revealFocusVisibleClass,
        )
        target.style.removeProperty('--reveal-delay')
        delete target.dataset[revealFromAttr]
      }
    }
  }, [])
}
