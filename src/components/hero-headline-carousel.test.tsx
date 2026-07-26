// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { crossfadeReleaseMs, headlineRotationMs } from '../lib/motion-timing'
import { HeroHeadlineCarousel } from './hero-headline-carousel'

const { reducedMotionMock } = vi.hoisted(() => ({
  reducedMotionMock: vi.fn(() => false),
}))

vi.mock('../lib/use-hydrated-reduced-motion', () => ({
  useHydratedReducedMotion: reducedMotionMock,
}))

const headlines = [
  'First decision-maker headline.',
  'Second decision-maker headline.',
  'Third decision-maker headline.',
  'Fourth decision-maker headline.',
  'Fifth decision-maker headline.',
  'Sixth decision-maker headline.',
] as const
const arrowGroupLabel = 'Change the hero headline'
const previousLabel = 'Previous headline'
const nextLabel = 'Next headline'
const pauseLabel = 'Pause automatic headline rotation'
const resumeLabel = 'Resume automatic headline rotation'
const reducedMotionLabel =
  'Automatic headline rotation is off because reduced motion is enabled'

function advance(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  reducedMotionMock.mockReturnValue(false)
  vi.unstubAllGlobals()
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: 'visible',
  })
})

describe('HeroHeadlineCarousel', () => {
  it('renders one semantic H1 with only previous and next arrow controls', () => {
    const { container } = render(<HeroHeadlineCarousel headlines={headlines} />)
    const heading = screen.getByRole('heading', {
      level: 1,
      name: headlines[0],
    })
    const arrowGroup = screen.getByRole('group', { name: arrowGroupLabel })
    const headlineLayers = container.querySelectorAll(
      '.hero-headline-carousel__headline-layer',
    )
    const sizerLayers = container.querySelectorAll(
      '.hero-headline-carousel__sizer-layer',
    )

    expect(heading).toHaveClass('hero-headline-carousel__headline')
    expect(heading).toHaveTextContent(headlines[0])
    expect(heading).not.toHaveTextContent(headlines[1])
    expect(container.querySelectorAll('h1')).toHaveLength(1)
    expect(headlineLayers).toHaveLength(1)
    expect(headlineLayers[0]).toHaveAttribute('data-active', 'true')
    expect(sizerLayers).toHaveLength(headlines.length)
    expect(sizerLayers[0]).toHaveTextContent(headlines[0])
    expect(sizerLayers[1]).toHaveTextContent(headlines[1])
    expect(sizerLayers[0].parentElement).toHaveAttribute('aria-hidden', 'true')
    expect(arrowGroup).toContainElement(
      screen.getByRole('button', { name: previousLabel }),
    )
    expect(arrowGroup).toContainElement(
      screen.getByRole('button', { name: nextLabel }),
    )
    expect(arrowGroup.querySelectorAll('button')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /Show headline/ }))
      .not.toBeInTheDocument()
    expect(screen.queryByText(/\d+\s*\/\s*\d+/)).not.toBeInTheDocument()
  })

  it('does not reserve carousel height or render controls for one headline', () => {
    const { container } = render(
      <HeroHeadlineCarousel headlines={[headlines[0]]} />,
    )

    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    expect(container.querySelector('.hero-headline-carousel__stage--rotating'))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: arrowGroupLabel }))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: pauseLabel }))
      .not.toBeInTheDocument()
  })

  it('holds each headline for ten seconds before a forward fade and slide transition', () => {
    vi.useFakeTimers()
    const { container } = render(
      <HeroHeadlineCarousel headlines={headlines} />,
    )
    const stage = container.querySelector('.hero-headline-carousel__stage')
    const heading = container.querySelector('h1')

    advance(headlineRotationMs - 1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    advance(1)

    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    const activeLayer = container.querySelector<HTMLElement>(
      '.hero-headline-carousel__headline-layer[data-active="true"]',
    )
    const exitingLayer = container.querySelector<HTMLElement>(
      '.hero-headline-carousel__headline-layer[data-exiting="true"]',
    )
    expect(
      activeLayer,
    ).toHaveAttribute('data-direction', 'forward')
    expect(exitingLayer).toHaveTextContent(headlines[0])
    expect(exitingLayer).toHaveAttribute('aria-hidden', 'true')
    expect(exitingLayer).toHaveAttribute('data-direction', 'forward')
    expect(screen.getByRole('button', { name: nextLabel }))
      .toHaveAttribute('aria-disabled', 'true')
    expect(
      container.querySelectorAll(
        '.hero-headline-carousel__headline-layer[data-active="true"], .hero-headline-carousel__headline-layer[data-exiting="true"]',
      ),
    ).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: nextLabel }))
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()

    advance(crossfadeReleaseMs)

    expect(
      container.querySelector(
        '.hero-headline-carousel__headline-layer[data-exiting="true"]',
      ),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: nextLabel }))
      .toHaveAttribute('aria-disabled', 'false')
    expect(container.querySelector('.hero-headline-carousel__stage')).toBe(stage)
    expect(container.querySelector('h1')).toBe(heading)
  })

  it('releases a transition after the fallback when animation events are unavailable', () => {
    vi.useFakeTimers()
    const { container } = render(
      <HeroHeadlineCarousel headlines={headlines} />,
    )

    advance(headlineRotationMs)
    advance(crossfadeReleaseMs - 1)
    expect(
      container.querySelector(
        '.hero-headline-carousel__headline-layer[data-exiting="true"]',
      ),
    ).toBeInTheDocument()

    advance(1)
    expect(
      container.querySelector(
        '.hero-headline-carousel__headline-layer[data-exiting="true"]',
      ),
    ).not.toBeInTheDocument()
  })

  it('uses bidirectional arrows, wraps, and restarts the full autoplay delay after manual use', () => {
    vi.useFakeTimers()
    const { container } = render(
      <HeroHeadlineCarousel headlines={headlines} />,
    )

    fireEvent.click(screen.getByRole('button', { name: previousLabel }))

    expect(screen.getByRole('heading', { level: 1, name: headlines[5] }))
      .toBeInTheDocument()
    expect(
      container.querySelector(
        '.hero-headline-carousel__headline-layer[data-active="true"]',
      ),
    ).toHaveAttribute('data-direction', 'backward')
    expect(container.querySelector('.sr-only')).toHaveTextContent(headlines[5])
    advance(crossfadeReleaseMs)
    advance(5000)
    fireEvent.click(screen.getByRole('button', { name: nextLabel }))

    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    expect(
      container.querySelector(
        '.hero-headline-carousel__headline-layer[data-active="true"]',
      ),
    ).toHaveAttribute('data-direction', 'forward')
    expect(container.querySelector('.sr-only')).toHaveTextContent(headlines[0])
    advance(crossfadeReleaseMs)
    advance(headlineRotationMs - 1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    advance(1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
  })

  it('supports explicit pause and resume controls', () => {
    vi.useFakeTimers()
    render(<HeroHeadlineCarousel headlines={headlines} />)

    fireEvent.click(screen.getByRole('button', { name: pauseLabel }))
    expect(screen.getByRole('button', { name: resumeLabel }))
      .toBeInTheDocument()
    advance(headlineRotationMs * 2)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: resumeLabel }))
    expect(screen.getByRole('button', { name: pauseLabel }))
      .toBeInTheDocument()
    advance(headlineRotationMs - 1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    advance(1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
  })

  it('pauses while hovered and resumes after the pointer leaves', () => {
    vi.useFakeTimers()
    const { container } = render(
      <HeroHeadlineCarousel headlines={headlines} />,
    )
    const carousel = container.querySelector('.hero-headline-carousel')

    expect(carousel).not.toBeNull()
    fireEvent.mouseEnter(carousel!)
    advance(headlineRotationMs * 2)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    fireEvent.mouseLeave(carousel!)
    advance(headlineRotationMs - 1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    advance(1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
  })

  it('restarts autoplay after a pointer-focused arrow changes the headline', () => {
    vi.useFakeTimers()
    render(<HeroHeadlineCarousel headlines={headlines} />)
    const nextButton = screen.getByRole('button', { name: nextLabel })
    const originalMatches = nextButton.matches.bind(nextButton)
    vi.spyOn(nextButton, 'matches').mockImplementation((selector) =>
      selector === ':focus-visible' ? false : originalMatches(selector),
    )

    fireEvent.focus(nextButton)
    fireEvent.click(nextButton)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    advance(crossfadeReleaseMs)
    advance(headlineRotationMs - 1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    advance(1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[2] }))
      .toBeInTheDocument()
  })

  it('stops autoplay when keyboard focus enters until rotation is resumed', () => {
    vi.useFakeTimers()
    render(<HeroHeadlineCarousel headlines={headlines} />)
    const nextButton = screen.getByRole('button', { name: nextLabel })
    const originalMatches = nextButton.matches.bind(nextButton)
    vi.spyOn(nextButton, 'matches').mockImplementation((selector) =>
      selector === ':focus-visible' ? true : originalMatches(selector),
    )

    fireEvent.focus(nextButton)
    advance(headlineRotationMs * 2)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    expect(screen.getByRole('button', { name: resumeLabel }))
      .toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: resumeLabel }))
    advance(headlineRotationMs)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
  })

  it('disables autoplay but retains instant arrow navigation for reduced motion', () => {
    vi.useFakeTimers()
    reducedMotionMock.mockReturnValue(true)
    const { container } = render(
      <HeroHeadlineCarousel headlines={headlines} />,
    )

    advance(headlineRotationMs * 2)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    expect(screen.getByRole('button', { name: reducedMotionLabel }))
      .toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: nextLabel }))
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    expect(
      container.querySelector(
        '.hero-headline-carousel__headline-layer[data-exiting="true"]',
      ),
    ).not.toBeInTheDocument()
  })

  it('wraps through all six headlines during autoplay', () => {
    vi.useFakeTimers()
    render(<HeroHeadlineCarousel headlines={headlines} />)

    for (let index = 1; index <= headlines.length; index += 1) {
      advance(headlineRotationMs)
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: headlines[index % headlines.length],
        }),
      ).toBeInTheDocument()
      advance(crossfadeReleaseMs)
    }
  })

  it('leaves one active autoplay timer in StrictMode and clears it on unmount', () => {
    vi.useFakeTimers()
    const { unmount } = render(
      <StrictMode>
        <HeroHeadlineCarousel headlines={headlines} />
      </StrictMode>,
    )

    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops rotation while the page is hidden and resumes when visible', () => {
    vi.useFakeTimers()
    render(<HeroHeadlineCarousel headlines={headlines} />)

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    })
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    advance(headlineRotationMs * 2)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    })
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    advance(headlineRotationMs - 1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    advance(1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
  })

  it('preserves the headline until at least half of the hero is visible', () => {
    vi.useFakeTimers()
    let observerCallback: IntersectionObserverCallback | undefined
    const disconnect = vi.fn()
    const observe = vi.fn()

    vi.stubGlobal(
      'IntersectionObserver',
      class {
        disconnect = disconnect
        observe = observe

        constructor(callback: IntersectionObserverCallback) {
          observerCallback = callback
        }
      },
    )
    const { unmount } = render(
      <HeroHeadlineCarousel headlines={headlines} />,
    )

    advance(headlineRotationMs * 2)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    act(() => {
      observerCallback?.(
        [
          {
            intersectionRatio: 0.2,
            isIntersecting: true,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      )
    })
    advance(headlineRotationMs * 2)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    act(() => {
      observerCallback?.(
        [
          {
            intersectionRatio: 0.6,
            isIntersecting: true,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      )
    })
    advance(headlineRotationMs - 1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    advance(1)
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    expect(observe).toHaveBeenCalledOnce()

    unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })
})
