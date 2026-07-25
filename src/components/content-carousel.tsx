import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { FocusEvent, KeyboardEvent, ReactNode, TouchEvent } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useHydratedReducedMotion } from '../lib/use-hydrated-reduced-motion'
import { cn } from '../lib/utils'

const rotationIntervalMs = 3000
const autoplayIntersectionRatio = 0.5
const transitionDurationMs = 420

type ContentCarouselProps<Item> = {
  ariaLabel: string
  className?: string
  getItemId: (item: Item) => string
  getItemLabel: (item: Item) => string
  groupId: string
  initialItemId?: string
  itemClassName?: string
  items: readonly Item[]
  renderPanel: (item: Item) => ReactNode
  renderSummary: (item: Item) => ReactNode
}

type SwipeOrigin = {
  identifier: number
  x: number
  y: number
}

function hashTarget() {
  if (typeof window === 'undefined') return ''
  const target = window.location.hash.slice(1)

  try {
    return decodeURIComponent(target)
  } catch {
    return target
  }
}

function linkedItemId(itemIds: readonly string[]) {
  const target = hashTarget()
  return (
    itemIds.find(
      (id) => target === id || target === `${id}-slide` || target === `${id}-panel`,
    ) ?? null
  )
}

function pushHash(target: string) {
  if (typeof window === 'undefined' || hashTarget() === target) return
  window.history.pushState(null, '', `#${target}`)
}

export function ContentCarousel<Item>({
  ariaLabel,
  className,
  getItemId,
  getItemLabel,
  groupId,
  initialItemId,
  itemClassName,
  items,
  renderPanel,
  renderSummary,
}: ContentCarouselProps<Item>) {
  const reducedMotion = useHydratedReducedMotion()
  const itemIds = useMemo(() => items.map(getItemId), [getItemId, items])
  const defaultId =
    initialItemId && itemIds.includes(initialItemId) ? initialItemId : itemIds[0] ?? null
  const [selectedId, setSelectedId] = useState<string | null>(defaultId)
  const [exitingId, setExitingId] = useState<string | null>(null)
  const [direction, setDirection] = useState<'backward' | 'forward'>('forward')
  const [playing, setPlaying] = useState(true)
  const [pointerInside, setPointerInside] = useState(false)
  const [focusInside, setFocusInside] = useState(false)
  const [pageVisible, setPageVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden',
  )
  const [inViewport, setInViewport] = useState(
    () =>
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window),
  )
  const [announcement, setAnnouncement] = useState('')
  const carouselRef = useRef<HTMLDivElement>(null)
  const swipeOrigin = useRef<SwipeOrigin | null>(null)
  const focusedInitialHash = useRef(false)
  const selectedIndex = selectedId ? itemIds.indexOf(selectedId) : -1
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0
  const activeId = itemIds[activeIndex] ?? null
  const canRotate = items.length > 1
  const transitionLocked = Boolean(exitingId && !reducedMotion)

  const selectIndex = useCallback(
    (
      nextIndex: number,
      { announce = false, updateHash = false } = {},
    ) => {
      if (updateHash && transitionLocked) return

      const wrappedIndex = (nextIndex + items.length) % items.length
      const nextId = itemIds[wrappedIndex]
      if (!nextId || nextId === activeId) return

      const nextDirection =
        nextIndex < activeIndex &&
        !(activeIndex === items.length - 1 && wrappedIndex === 0)
          ? 'backward'
          : 'forward'

      setDirection(nextDirection)
      setExitingId(reducedMotion ? null : activeId)
      setSelectedId(nextId)

      if (updateHash) {
        setPlaying(false)
        pushHash(nextId)
      }
      if (announce) {
        setAnnouncement(getItemLabel(items[wrappedIndex]))
      }
    },
    [
      activeId,
      activeIndex,
      getItemLabel,
      itemIds,
      items,
      reducedMotion,
      transitionLocked,
    ],
  )

  useEffect(() => {
    const updatePageVisibility = () => {
      setPageVisible(document.visibilityState !== 'hidden')
    }

    document.addEventListener('visibilitychange', updatePageVisibility)
    return () => document.removeEventListener('visibilitychange', updatePageVisibility)
  }, [])

  useEffect(() => {
    const carousel = carouselRef.current
    if (!carousel) return
    if (!('IntersectionObserver' in window)) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInViewport(
          Boolean(
            entry?.isIntersecting &&
            entry.intersectionRatio >= autoplayIntersectionRatio,
          ),
        )
      },
      { threshold: [autoplayIntersectionRatio] },
    )
    observer.observe(carousel)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (
      !canRotate ||
      reducedMotion ||
      !playing ||
      !pageVisible ||
      !inViewport ||
      pointerInside ||
      focusInside
    ) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      selectIndex(activeIndex + 1)
    }, rotationIntervalMs)

    return () => window.clearTimeout(timeoutId)
  }, [
    activeIndex,
    canRotate,
    focusInside,
    inViewport,
    itemIds,
    items.length,
    pageVisible,
    playing,
    pointerInside,
    reducedMotion,
    selectIndex,
  ])

  useEffect(() => {
    if (!exitingId) return

    if (reducedMotion) {
      const frameId = window.requestAnimationFrame(() => {
        setExitingId((current) => (current === exitingId ? null : current))
      })
      return () => window.cancelAnimationFrame(frameId)
    }

    const timeoutId = window.setTimeout(() => {
      setExitingId((current) => (current === exitingId ? null : current))
    }, transitionDurationMs)
    return () => window.clearTimeout(timeoutId)
  }, [exitingId, reducedMotion])

  useEffect(() => {
    const revealLinkedItem = () => {
      const nextId = linkedItemId(itemIds)
      if (!nextId) {
        if (hashTarget() === groupId) {
          const defaultIndex = defaultId ? itemIds.indexOf(defaultId) : -1
          if (defaultIndex >= 0) {
            selectIndex(defaultIndex)
          }
        }
        return
      }

      const nextIndex = itemIds.indexOf(nextId)
      selectIndex(nextIndex)
      window.requestAnimationFrame(() => {
        document.getElementById(nextId)?.focus({ preventScroll: true })
      })
    }

    window.addEventListener('hashchange', revealLinkedItem)
    window.addEventListener('popstate', revealLinkedItem)
    if (!focusedInitialHash.current) {
      focusedInitialHash.current = true
      revealLinkedItem()
    }
    return () => {
      window.removeEventListener('hashchange', revealLinkedItem)
      window.removeEventListener('popstate', revealLinkedItem)
    }
  }, [defaultId, groupId, itemIds, selectIndex])

  if (items.length === 0 || !activeId) return null

  const handleArrowKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      selectIndex(activeIndex - 1, { announce: true, updateHash: true })
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      selectIndex(activeIndex + 1, { announce: true, updateHash: true })
    } else if (event.key === 'Home') {
      event.preventDefault()
      selectIndex(0, { announce: true, updateHash: true })
    } else if (event.key === 'End') {
      event.preventDefault()
      selectIndex(items.length - 1, { announce: true, updateHash: true })
    }
  }

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      swipeOrigin.current = null
      return
    }

    const touch = event.touches[0]
    swipeOrigin.current = touch
      ? { identifier: touch.identifier, x: touch.clientX, y: touch.clientY }
      : null
  }

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const origin = swipeOrigin.current
    swipeOrigin.current = null
    const touch = Array.from(event.changedTouches).find(
      ({ identifier }) => identifier === origin?.identifier,
    )
    if (!origin || !touch) return

    const horizontalTravel = touch.clientX - origin.x
    const verticalTravel = touch.clientY - origin.y
    if (Math.abs(horizontalTravel) < 48 || Math.abs(horizontalTravel) <= Math.abs(verticalTravel)) {
      return
    }

    selectIndex(activeIndex + (horizontalTravel < 0 ? 1 : -1), {
      announce: true,
      updateHash: true,
    })
  }

  const leaveFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocusInside(false)
    }
  }

  return (
    <div
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      className={cn('content-carousel', className)}
      onBlurCapture={leaveFocus}
      onFocusCapture={(event) => {
        setFocusInside(true)
        if (!(event.target instanceof HTMLElement) || !event.target.dataset.autoplayControl) {
          setPlaying(false)
        }
      }}
      onMouseEnter={() => setPointerInside(true)}
      onMouseLeave={() => setPointerInside(false)}
      ref={carouselRef}
      role="region"
    >
      <div className="content-carousel__stage">
        <button
          aria-label={
            reducedMotion
              ? `Automatic ${ariaLabel.toLowerCase()} rotation is off because reduced motion is enabled`
              : playing
                ? `Pause automatic ${ariaLabel.toLowerCase()} rotation`
                : `Resume automatic ${ariaLabel.toLowerCase()} rotation`
          }
          className="content-carousel__autoplay-control"
          data-autoplay-control="true"
          disabled={reducedMotion || !canRotate}
          onClick={() => setPlaying((current) => !current)}
          type="button"
        >
          {reducedMotion ? 'Automatic rotation off' : playing ? 'Pause rotation' : 'Resume rotation'}
        </button>

        <div
          aria-label={`${ariaLabel} navigation`}
          className="content-carousel__controls"
          role="group"
        >
          <button
            aria-label={`Previous ${ariaLabel.toLowerCase()} slide`}
            aria-disabled={transitionLocked || undefined}
            className="content-carousel__arrow content-carousel__arrow--previous"
            disabled={!canRotate}
            onClick={() =>
              selectIndex(activeIndex - 1, { announce: true, updateHash: true })
            }
            onKeyDown={handleArrowKeyDown}
            type="button"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          </button>

          <button
            aria-label={`Next ${ariaLabel.toLowerCase()} slide`}
            aria-disabled={transitionLocked || undefined}
            className="content-carousel__arrow content-carousel__arrow--next"
            disabled={!canRotate}
            onClick={() =>
              selectIndex(activeIndex + 1, { announce: true, updateHash: true })
            }
            onKeyDown={handleArrowKeyDown}
            type="button"
          >
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <div
          className="content-carousel__viewport"
          onTouchCancel={() => {
            swipeOrigin.current = null
          }}
          onTouchEnd={handleTouchEnd}
          onTouchStart={handleTouchStart}
        >
          {items.map((item) => {
            const itemId = getItemId(item)
            const isActive = itemId === activeId
            const isExiting = !reducedMotion && itemId === exitingId

            return (
              <article
                aria-hidden={isActive ? undefined : true}
                aria-label={getItemLabel(item)}
                aria-roledescription="slide"
                className={cn('content-carousel__slide photo-card', itemClassName)}
                data-active={isActive}
                data-direction={direction}
                data-exiting={isExiting || undefined}
                id={itemId}
                inert={!isActive}
                key={itemId}
                onAnimationEnd={(event) => {
                  if (!isExiting) return
                  if (
                    event.target instanceof Element &&
                    event.currentTarget !== event.target
                  ) {
                    return
                  }
                  setExitingId((current) => (current === itemId ? null : current))
                }}
                role="group"
                tabIndex={isActive ? 0 : -1}
              >
                <div className="content-carousel__summary">
                  {renderSummary(item)}
                </div>
                <div id={`${itemId}-slide`}>{renderPanel(item)}</div>
              </article>
            )
          })}
        </div>
      </div>

      <span aria-atomic="true" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}
