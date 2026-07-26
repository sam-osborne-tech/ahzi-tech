import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import type { FocusEvent, KeyboardEvent, ReactNode, TouchEvent } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  autoplayIntersectionRatio,
  crossfadeReleaseMs,
  panelRotationMs,
} from '../lib/motion-timing'
import { useHydratedReducedMotion } from '../lib/use-hydrated-reduced-motion'
import { cn } from '../lib/utils'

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
  const [leavingId, setLeavingId] = useState<string | null>(null)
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

  // Every selection change records the outgoing slide so both layers are painted
  // during the change and the panel dissolves. Reduced motion keeps a single
  // layer and swaps instantly.
  const showItem = useCallback(
    (nextId: string | null, nextDirection: 'backward' | 'forward') => {
      if (!nextId || nextId === activeId) return

      setDirection(nextDirection)
      setLeavingId(reducedMotion ? null : activeId)
      setSelectedId(nextId)
    },
    [activeId, reducedMotion],
  )

  useEffect(() => {
    if (!leavingId) return

    const timeoutId = window.setTimeout(() => setLeavingId(null), crossfadeReleaseMs)
    return () => window.clearTimeout(timeoutId)
  }, [leavingId])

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
      showItem(itemIds[(activeIndex + 1) % items.length] ?? null, 'forward')
    }, panelRotationMs)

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
    showItem,
  ])

  useEffect(() => {
    const revealLinkedItem = () => {
      const nextId = linkedItemId(itemIds)
      if (!nextId) {
        if (hashTarget() === groupId) {
          showItem(defaultId, 'backward')
        }
        return
      }

      const nextIndex = itemIds.indexOf(nextId)
      showItem(nextId, nextIndex < activeIndex ? 'backward' : 'forward')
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
  }, [activeIndex, defaultId, groupId, itemIds, showItem])

  useEffect(() => {
    if (!activeId) return

    const picker = document.getElementById(`${activeId}-picker`)
    const pickerList = picker?.parentElement
    if (!picker || !pickerList || typeof pickerList.scrollTo !== 'function') return

    const frameId = window.requestAnimationFrame(() => {
      const pickerStart = picker.offsetLeft
      const pickerEnd = pickerStart + picker.offsetWidth
      const visibleStart = pickerList.scrollLeft
      const visibleEnd = visibleStart + pickerList.clientWidth
      if (pickerStart >= visibleStart && pickerEnd <= visibleEnd) return

      pickerList.scrollTo({
        behavior: reducedMotion ? 'auto' : 'smooth',
        left: Math.max(
          0,
          pickerStart - (pickerList.clientWidth - picker.offsetWidth) / 2,
        ),
      })
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [activeId, reducedMotion])

  if (items.length === 0 || !activeId) return null

  const selectIndex = (nextIndex: number) => {
    setPlaying(false)
    const wrappedIndex = (nextIndex + items.length) % items.length
    const nextId = itemIds[wrappedIndex]
    if (!nextId || nextId === activeId) return

    showItem(
      nextId,
      nextIndex < activeIndex && !(activeIndex === items.length - 1 && wrappedIndex === 0)
        ? 'backward'
        : 'forward',
    )
    pushHash(nextId)
    setAnnouncement(
      `${getItemLabel(items[wrappedIndex])}, slide ${wrappedIndex + 1} of ${items.length}`,
    )
  }

  const focusPicker = (nextIndex: number) => {
    selectIndex(nextIndex)
    document.getElementById(`${itemIds[nextIndex]}-picker`)?.focus()
  }

  const handlePickerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusPicker((activeIndex - 1 + items.length) % items.length)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusPicker((activeIndex + 1) % items.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusPicker(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusPicker(items.length - 1)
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

    selectIndex(activeIndex + (horizontalTravel < 0 ? 1 : -1))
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
      onFocusCapture={() => setFocusInside(true)}
      onMouseEnter={() => setPointerInside(true)}
      onMouseLeave={() => setPointerInside(false)}
      ref={carouselRef}
      role="region"
    >
      <div className="content-carousel__controls">
        <button
          aria-label={`Previous ${ariaLabel.toLowerCase()} slide`}
          className="content-carousel__arrow"
          disabled={!canRotate}
          onClick={() => selectIndex(activeIndex - 1)}
          type="button"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Previous</span>
        </button>

        <div
          aria-label={`Choose a ${ariaLabel.toLowerCase()} slide`}
          className="content-carousel__tabs"
          onKeyDown={handlePickerKeyDown}
          role="tablist"
        >
          {items.map((item, index) => {
            const itemId = getItemId(item)
            const isActive = itemId === activeId

            return (
              <button
                aria-controls={itemId}
                aria-label={`Show ${getItemLabel(item)}`}
                aria-selected={isActive}
                className="content-carousel__tab"
                id={`${itemId}-picker`}
                key={itemId}
                onClick={() => selectIndex(index)}
                role="tab"
                tabIndex={isActive ? 0 : -1}
                type="button"
              >
                <span aria-hidden="true" className="content-carousel__tab-index">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="content-carousel__tab-label">{getItemLabel(item)}</span>
              </button>
            )
          })}
        </div>

        <div className="content-carousel__meta">
          <span aria-hidden="true" className="content-carousel__status">
            {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
          <button
            aria-label={
              reducedMotion
                ? `Automatic ${ariaLabel.toLowerCase()} rotation is off because reduced motion is enabled`
                : playing
                  ? `Pause ${ariaLabel.toLowerCase()} rotation`
                  : `Play ${ariaLabel.toLowerCase()} rotation`
            }
            className={cn(
              'content-carousel__toggle',
              reducedMotion && 'content-carousel__toggle--disabled',
            )}
            disabled={reducedMotion || !canRotate}
            onClick={() => setPlaying((current) => !current)}
            type="button"
          >
            {playing && !reducedMotion ? (
              <Pause aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>{reducedMotion ? 'Manual' : playing ? 'Pause' : 'Play'}</span>
          </button>
        </div>
        <span aria-atomic="true" aria-live="polite" className="sr-only">
          {announcement}
        </span>

        <button
          aria-label={`Next ${ariaLabel.toLowerCase()} slide`}
          className="content-carousel__arrow content-carousel__arrow--next"
          disabled={!canRotate}
          onClick={() => selectIndex(activeIndex + 1)}
          type="button"
        >
          <span>Next</span>
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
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
        {items.map((item, index) => {
          const itemId = getItemId(item)
          const isActive = itemId === activeId
          const isLeaving = itemId === leavingId

          return (
            <article
              aria-hidden={isActive ? undefined : true}
              aria-labelledby={`${itemId}-picker`}
              className={cn('content-carousel__slide photo-card', itemClassName)}
              data-active={isActive}
              data-direction={direction}
              data-leaving={isLeaving || undefined}
              id={itemId}
              inert={!isActive}
              key={itemId}
              onAnimationEnd={isLeaving ? () => setLeavingId(null) : undefined}
              role="tabpanel"
              tabIndex={isActive ? 0 : -1}
            >
              <div className="content-carousel__summary">
                <span aria-hidden="true" className="content-carousel__index">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">{renderSummary(item)}</span>
              </div>
              <div id={`${itemId}-slide`}>{renderPanel(item)}</div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
