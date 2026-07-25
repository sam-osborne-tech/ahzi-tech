import { Pause, Play } from 'lucide-react'
import type { FocusEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useHydratedReducedMotion } from '../lib/use-hydrated-reduced-motion'
import { cn } from '../lib/utils'

const rotationIntervalMs = 3000
const autoplayIntersectionRatio = 0.5

export function HeroHeadlineCarousel({
  headlines,
}: {
  headlines: readonly string[]
}) {
  const reducedMotion = useHydratedReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [hasChanged, setHasChanged] = useState(false)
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
  const activeHeadline = headlines[activeIndex] ?? headlines[0] ?? ''
  const canRotate = headlines.length > 1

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

    const intervalId = window.setInterval(() => {
      setHasChanged(true)
      setActiveIndex((currentIndex) => (currentIndex + 1) % headlines.length)
    }, rotationIntervalMs)

    return () => window.clearInterval(intervalId)
  }, [
    canRotate,
    focusInside,
    headlines.length,
    inViewport,
    pageVisible,
    playing,
    pointerInside,
    reducedMotion,
  ])

  if (!activeHeadline) return null

  const selectHeadline = (index: number) => {
    const headline = headlines[index]
    if (!headline) return

    setActiveIndex(index)
    setHasChanged(true)
    setPlaying(false)
    setAnnouncement(`Headline ${index + 1} of ${headlines.length}: ${headline}`)
  }

  const leaveFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocusInside(false)
    }
  }

  return (
    <div
      className="hero-headline-carousel mt-8"
      onBlurCapture={leaveFocus}
      onFocusCapture={() => setFocusInside(true)}
      onMouseEnter={() => setPointerInside(true)}
      onMouseLeave={() => setPointerInside(false)}
      ref={carouselRef}
    >
      <div
        className={cn(
          'hero-headline-carousel__stage max-w-5xl',
          canRotate && 'hero-headline-carousel__stage--rotating',
          canRotate && hasChanged && 'hero-headline-carousel__stage--changed',
        )}
      >
        <h1
          aria-live="off"
          className="arcade-title hero-headline-carousel__headline text-balance text-5xl font-semibold leading-[0.98] text-[var(--foreground)] sm:text-7xl"
          key={activeHeadline}
        >
          {activeHeadline}
        </h1>
      </div>

      {canRotate ? (
        <div
          aria-label="Choose the hero headline"
          className="hero-headline-carousel__controls"
          role="group"
        >
          <span aria-hidden="true" className="hero-headline-carousel__status">
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(headlines.length).padStart(2, '0')}
          </span>
          <div className="hero-headline-carousel__selectors">
            {headlines.map((headline, index) => (
              <button
                aria-label={`Show headline ${index + 1}: ${headline}`}
                aria-pressed={index === activeIndex}
                className="hero-headline-carousel__selector"
                key={headline}
                onClick={() => selectHeadline(index)}
                type="button"
              >
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </div>
          <button
            aria-label={
              reducedMotion
                ? 'Automatic headline rotation is off because reduced motion is enabled'
                : playing
                  ? 'Pause headline rotation'
                  : 'Play headline rotation'
            }
            className={cn(
              'hero-headline-carousel__toggle',
              reducedMotion && 'hero-headline-carousel__toggle--disabled',
            )}
            disabled={reducedMotion}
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
      ) : null}
      <span aria-atomic="true" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}
