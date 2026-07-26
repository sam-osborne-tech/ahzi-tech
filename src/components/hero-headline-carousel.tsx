import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import type { FocusEvent } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useHydratedReducedMotion } from '../lib/use-hydrated-reduced-motion'
import { cn } from '../lib/utils'

const rotationIntervalMs = 3000
const transitionFallbackMs = 700
const autoplayIntersectionRatio = 0.5
const headlineLayerClassName = 'hero-headline-carousel__headline-layer'
const headlineTypographyClassName =
  'arcade-title text-balance text-5xl font-semibold leading-[0.98] text-[var(--foreground)] sm:text-7xl'
const arrowClassName = 'hero-headline-carousel__arrow'

type Direction = 'backward' | 'forward'

export function HeroHeadlineCarousel({
  headlines,
}: {
  headlines: readonly string[]
}) {
  const reducedMotion = useHydratedReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [exitingIndex, setExitingIndex] = useState<number | null>(null)
  const [direction, setDirection] = useState<Direction>('forward')
  const [transitionLocked, setTransitionLocked] = useState(false)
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
  const activeIndexRef = useRef(0)
  const transitionLockedRef = useRef(false)
  const activeHeadline = headlines[activeIndex] ?? headlines[0] ?? ''
  const exitingHeadline =
    exitingIndex === null ? null : headlines[exitingIndex] ?? null
  const canRotate = headlines.length > 1

  const finishTransition = useCallback(() => {
    transitionLockedRef.current = false
    setTransitionLocked(false)
    setExitingIndex(null)
  }, [])

  const finishAnimatedTransition = useCallback(() => {
    finishTransition()
  }, [finishTransition])

  const changeHeadline = useCallback(
    (
      requestedIndex: number,
      nextDirection: Direction,
      manual: boolean,
    ) => {
      if (!canRotate || transitionLockedRef.current) return

      const wrappedIndex =
        (requestedIndex + headlines.length) % headlines.length
      const currentIndex = activeIndexRef.current
      const nextHeadline = headlines[wrappedIndex]
      if (!nextHeadline || wrappedIndex === currentIndex) return

      setDirection(nextDirection)
      if (reducedMotion) {
        finishTransition()
      } else {
        transitionLockedRef.current = true
        setTransitionLocked(true)
        setExitingIndex(currentIndex)
      }

      activeIndexRef.current = wrappedIndex
      setActiveIndex(wrappedIndex)

      if (manual) {
        setPlaying(false)
        setAnnouncement(nextHeadline)
      }
    },
    [canRotate, finishTransition, headlines, reducedMotion],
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

    const intervalId = window.setInterval(() => {
      changeHeadline(activeIndexRef.current + 1, 'forward', false)
    }, rotationIntervalMs)

    return () => window.clearInterval(intervalId)
  }, [
    canRotate,
    changeHeadline,
    focusInside,
    inViewport,
    pageVisible,
    playing,
    pointerInside,
    reducedMotion,
  ])

  useEffect(() => {
    if (exitingIndex === null) return

    const timeoutId = window.setTimeout(
      finishTransition,
      reducedMotion ? 0 : transitionFallbackMs,
    )
    return () => window.clearTimeout(timeoutId)
  }, [exitingIndex, finishTransition, reducedMotion])

  if (!activeHeadline) return null

  const leaveFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocusInside(false)
    }
  }

  return (
    <div
      className="hero-headline-carousel mt-8"
      onBlurCapture={leaveFocus}
      onFocusCapture={() => {
        setFocusInside(true)
        setPlaying(false)
      }}
      onMouseEnter={() => setPointerInside(true)}
      onMouseLeave={() => setPointerInside(false)}
      ref={carouselRef}
    >
      <div className="hero-headline-carousel__frame">
        <div
          className={cn(
            'hero-headline-carousel__stage max-w-5xl',
            canRotate && 'hero-headline-carousel__stage--rotating',
          )}
        >
          <div
            aria-hidden="true"
            className={cn(
              headlineTypographyClassName,
              'hero-headline-carousel__sizer',
            )}
          >
            {headlines.map((headline) => (
              <span
                className="hero-headline-carousel__sizer-layer"
                key={headline}
              >
                {headline}
              </span>
            ))}
          </div>
          <h1
            aria-live="off"
            className={cn(
              headlineTypographyClassName,
              'hero-headline-carousel__headline',
            )}
          >
            {exitingHeadline ? (
              <span
                aria-hidden="true"
                className={headlineLayerClassName}
                data-direction={direction}
                data-exiting="true"
                key={`exiting-${exitingIndex}`}
              >
                {exitingHeadline}
              </span>
            ) : null}
            <span
              className={headlineLayerClassName}
              data-active="true"
              data-animated={Boolean(exitingHeadline) || undefined}
              data-direction={direction}
              key={`active-${activeIndex}`}
              onAnimationEnd={finishAnimatedTransition}
            >
              {activeHeadline}
            </span>
          </h1>
        </div>

        {canRotate ? (
          <>
            <div
              aria-label="Change the hero headline"
              className="hero-headline-carousel__controls"
              role="group"
            >
              <button
                aria-disabled={transitionLocked}
                aria-label="Previous headline"
                className={arrowClassName}
                data-direction="backward"
                onClick={() =>
                  changeHeadline(activeIndexRef.current - 1, 'backward', true)
                }
                type="button"
              >
                <ArrowLeft aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                aria-disabled={transitionLocked}
                aria-label="Next headline"
                className={arrowClassName}
                data-direction="forward"
                onClick={() =>
                  changeHeadline(activeIndexRef.current + 1, 'forward', true)
                }
                type="button"
              >
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <button
              aria-label={
                reducedMotion
                  ? 'Automatic headline rotation is off because reduced motion is enabled'
                  : playing
                    ? 'Pause automatic headline rotation'
                    : 'Resume automatic headline rotation'
              }
              className="hero-headline-carousel__autoplay-control"
              disabled={reducedMotion}
              onClick={() => setPlaying((current) => !current)}
              type="button"
            >
              {playing && !reducedMotion ? (
                <Pause aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Play aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span>{playing && !reducedMotion ? 'Pause rotation' : 'Resume rotation'}</span>
            </button>
          </>
        ) : null}
      </div>
      <span aria-atomic="true" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}
