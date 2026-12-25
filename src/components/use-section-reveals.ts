import { useEffect } from 'react'

const pendingClass = 'reveal-pending'
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const revealMargin = '0px 0px -10% 0px'
const revealedClass = 'reveal-in'
const targetSelector = '[data-reveal]'

function onScreen(target: Element) {
  const { bottom, top } = target.getBoundingClientRect()
  return top < window.innerHeight && bottom > 0
}

function createRevealObserver() {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        target.classList.add(revealedClass)
        observer.unobserve(target)
      }
    },
    { rootMargin: revealMargin },
  )
  return observer
}

// Keyboard focus never waits for a reveal: whatever holds it is shown at once.
function revealFocused({ target }: Event) {
  if (!(target instanceof Element)) return
  target.closest(targetSelector)?.classList.remove(pendingClass)
}

// Content stays visible without script. With motion allowed, each block below
// the first screen is revealed once as it scrolls in, and then stays.
export function useSectionReveals() {
  useEffect(() => {
    if (window.matchMedia(reducedMotionQuery).matches) return

    const targets = [...document.querySelectorAll(targetSelector)]
    const observer = createRevealObserver()
    for (const target of targets) {
      if (onScreen(target)) continue
      target.classList.add(pendingClass)
      observer.observe(target)
    }
    document.addEventListener('focusin', revealFocused)

    return () => {
      observer.disconnect()
      document.removeEventListener('focusin', revealFocused)
      targets.forEach((target) => target.classList.remove(pendingClass, revealedClass))
    }
  }, [])
}
