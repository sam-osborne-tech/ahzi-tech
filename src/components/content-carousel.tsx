import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { KeyboardEvent, ReactNode, TouchEvent } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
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
  const itemIds = useMemo(() => items.map(getItemId), [getItemId, items])
  const defaultId =
    initialItemId && itemIds.includes(initialItemId) ? initialItemId : itemIds[0] ?? null
  const [selectedId, setSelectedId] = useState<string | null>(
    () => linkedItemId(itemIds) ?? defaultId,
  )
  const [direction, setDirection] = useState<'backward' | 'forward'>('forward')
  const swipeOrigin = useRef<SwipeOrigin | null>(null)
  const focusedInitialHash = useRef(false)
  const selectedIndex = selectedId ? itemIds.indexOf(selectedId) : -1
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0
  const activeId = itemIds[activeIndex] ?? null

  useEffect(() => {
    const revealLinkedItem = () => {
      const nextId = linkedItemId(itemIds)
      if (!nextId) {
        if (hashTarget() === groupId) {
          setDirection('backward')
          setSelectedId(defaultId)
        }
        return
      }

      const nextIndex = itemIds.indexOf(nextId)
      setDirection(nextIndex < activeIndex ? 'backward' : 'forward')
      setSelectedId(nextId)
      window.requestAnimationFrame(() => {
        document.getElementById(nextId)?.focus({ preventScroll: true })
      })
    }

    window.addEventListener('hashchange', revealLinkedItem)
    window.addEventListener('popstate', revealLinkedItem)
    if (!focusedInitialHash.current) {
      focusedInitialHash.current = true
      const initialLinkedId = linkedItemId(itemIds)
      if (initialLinkedId) {
        window.requestAnimationFrame(() => {
          document.getElementById(initialLinkedId)?.focus({ preventScroll: true })
        })
      }
    }
    return () => {
      window.removeEventListener('hashchange', revealLinkedItem)
      window.removeEventListener('popstate', revealLinkedItem)
    }
  }, [activeIndex, defaultId, groupId, itemIds])

  if (items.length === 0 || !activeId) return null

  const selectIndex = (nextIndex: number) => {
    const boundedIndex = Math.min(Math.max(nextIndex, 0), items.length - 1)
    const nextId = itemIds[boundedIndex]
    if (!nextId || nextId === activeId) return

    setDirection(boundedIndex < activeIndex ? 'backward' : 'forward')
    setSelectedId(nextId)
    pushHash(nextId)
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

  return (
    <div
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      className={cn('content-carousel', className)}
      role="region"
    >
      <div className="content-carousel__controls">
        <button
          aria-label={`Previous ${ariaLabel.toLowerCase()} slide`}
          className="content-carousel__arrow"
          disabled={activeIndex === 0}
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

        <span aria-hidden="true" className="content-carousel__status">
          {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
        </span>
        <span aria-atomic="true" aria-live="polite" className="sr-only">
          {getItemLabel(items[activeIndex])}, slide {activeIndex + 1} of {items.length}
        </span>

        <button
          aria-label={`Next ${ariaLabel.toLowerCase()} slide`}
          className="content-carousel__arrow content-carousel__arrow--next"
          disabled={activeIndex === items.length - 1}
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

          return (
            <article
              aria-labelledby={`${itemId}-picker`}
              className={cn('content-carousel__slide photo-card', itemClassName)}
              data-direction={direction}
              hidden={!isActive}
              id={itemId}
              key={itemId}
              role="tabpanel"
              tabIndex={isActive ? 0 : undefined}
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
