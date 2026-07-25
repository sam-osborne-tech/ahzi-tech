// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
  it('renders only the active text inside one H1 and six direct selectors', () => {
    const { container } = render(<HeroHeadlineCarousel headlines={headlines} />)
    const heading = screen.getByRole('heading', {
      level: 1,
      name: headlines[0],
    })

    expect(heading).toHaveClass('hero-headline-carousel__headline')
    expect(heading).toHaveTextContent(headlines[0])
    expect(heading).not.toHaveTextContent(headlines[1])
    expect(container.querySelector('.hero-headline-carousel__stage--rotating'))
      .toContainElement(heading)
    expect(container.querySelector('.hero-headline-carousel__stage--changed'))
      .not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Choose the hero headline' }))
      .toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Show headline/ })).toHaveLength(6)
  })

  it('does not reserve carousel height or render controls for one headline', () => {
    const { container } = render(
      <HeroHeadlineCarousel headlines={[headlines[0]]} />,
    )

    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    expect(container.querySelector('.hero-headline-carousel__stage--rotating'))
      .not.toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Choose the hero headline' }),
    ).not.toBeInTheDocument()
  })

  it('rotates every three seconds and pauses after direct selection', async () => {
    vi.useFakeTimers()
    render(<HeroHeadlineCarousel headlines={headlines} />)

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    expect(document.querySelector('.hero-headline-carousel__stage--changed'))
      .toBeInTheDocument()

    const fourthSelector = screen.getByRole('button', {
      name: `Show headline 4: ${headlines[3]}`,
    })
    act(() => {
      fourthSelector.click()
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[3] }))
      .toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play headline rotation' }))
      .toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[3] }))
      .toBeInTheDocument()
  })

  it('supports explicit pause and resume controls', async () => {
    const user = userEvent.setup()
    render(<HeroHeadlineCarousel headlines={headlines} />)

    await user.click(screen.getByRole('button', { name: 'Pause headline rotation' }))
    expect(screen.getByRole('button', { name: 'Play headline rotation' }))
      .toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Play headline rotation' }))
    expect(screen.getByRole('button', { name: 'Pause headline rotation' }))
      .toBeInTheDocument()
  })

  it('pauses while hovered and resumes after the pointer leaves', () => {
    vi.useFakeTimers()
    const { container } = render(<HeroHeadlineCarousel headlines={headlines} />)
    const carousel = container.querySelector('.hero-headline-carousel')

    expect(carousel).not.toBeNull()
    fireEvent.mouseEnter(carousel!)
    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    fireEvent.mouseLeave(carousel!)
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
  })

  it('pauses while focus is inside and resumes after focus leaves', () => {
    vi.useFakeTimers()
    const { container } = render(<HeroHeadlineCarousel headlines={headlines} />)
    const pauseButton = screen.getByRole('button', {
      name: 'Pause headline rotation',
    })

    fireEvent.focus(pauseButton)
    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    fireEvent.blur(pauseButton, { relatedTarget: document.body })
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    expect(container.querySelector('.hero-headline-carousel')).toBeInTheDocument()
  })

  it('disables automatic rotation when reduced motion is enabled', () => {
    vi.useFakeTimers()
    reducedMotionMock.mockReturnValue(true)
    render(<HeroHeadlineCarousel headlines={headlines} />)

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Automatic headline rotation is off because reduced motion is enabled',
      }),
    ).toBeDisabled()
  })

  it('wraps from the final headline back to the first', () => {
    vi.useFakeTimers()
    render(<HeroHeadlineCarousel headlines={headlines} />)

    act(() => {
      vi.advanceTimersByTime(18000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()
  })

  it('leaves one active interval in StrictMode and clears it on unmount', () => {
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
    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[0] }))
      .toBeInTheDocument()

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    })
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
  })

  it('preserves the visible headline while the hero is offscreen', () => {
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
    render(<HeroHeadlineCarousel headlines={headlines} />)

    act(() => {
      vi.advanceTimersByTime(6000)
    })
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
    act(() => {
      vi.advanceTimersByTime(3000)
    })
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
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByRole('heading', { level: 1, name: headlines[1] }))
      .toBeInTheDocument()
    expect(observe).toHaveBeenCalled()
    expect(disconnect).not.toHaveBeenCalled()
  })
})
