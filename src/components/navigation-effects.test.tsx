// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ScrollProgress } from './scroll-progress'
import { useSectionReveals } from './use-section-reveals'
import { useStableHashNavigation } from './use-stable-hash-navigation'

type ObserverCallback = IntersectionObserverCallback

function makeRect(top: number, height = 100): DOMRect {
  return {
    bottom: top + height,
    height,
    left: 0,
    right: 100,
    toJSON: () => ({}),
    top,
    width: 100,
    x: 0,
    y: top,
  }
}

class IntersectionObserverMock {
  static instances: IntersectionObserverMock[] = []

  callback: ObserverCallback
  disconnect = vi.fn()
  observe = vi.fn()
  root = null
  rootMargin = '0px'
  thresholds = [0]
  takeRecords = vi.fn(() => [])
  unobserve = vi.fn()

  constructor(callback: ObserverCallback, options: IntersectionObserverInit = {}) {
    this.callback = callback
    this.rootMargin = options.rootMargin ?? '0px'
    this.thresholds = Array.isArray(options.threshold)
      ? options.threshold
      : [options.threshold ?? 0]
    IntersectionObserverMock.instances.push(this)
  }

  emit(entries: Partial<IntersectionObserverEntry>[]) {
    this.callback(entries as IntersectionObserverEntry[], this as unknown as IntersectionObserver)
  }
}

function RevealFixture() {
  useSectionReveals()

  return (
    <div className="arcade-shell">
      <main>
        <section className="arcade-hero">Hero</section>
        <section>
          <div className="photo-card" data-testid="revealed-surface">
            <div className="section-heading" data-testid="revealed-card">
              Content
              <button className="control-surface" type="button">
                Focus card control
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function HashNavigationFixture() {
  useStableHashNavigation()

  return (
    <>
      <header>Header</header>
      <section id="target">Target</section>
      <section id="legacy-target">Legacy target</section>
    </>
  )
}

beforeEach(() => {
  IntersectionObserverMock.instances = []
  vi.stubGlobal('IntersectionObserver', IntersectionObserverMock)
})

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('navigation effects', () => {
  it('reports page progress without adding decorative section dots', () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true,
      value: 2000,
    })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 1000 })
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 })

    render(<ScrollProgress />)

    expect(screen.getByRole('progressbar', { name: 'Page scroll progress' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    )
    expect(screen.queryByRole('navigation', { name: 'Section navigation' })).not.toBeInTheDocument()
    expect(IntersectionObserverMock.instances).toHaveLength(0)
  })

  it('reveals each card once and keeps it visible through reverse scrolling', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 1500,
      height: 300,
      left: 0,
      right: 100,
      toJSON: () => ({}),
      top: 1200,
      width: 100,
      x: 0,
      y: 1200,
    })

    const { unmount } = render(<RevealFixture />)
    const card = screen.getByTestId('revealed-card')

    expect(IntersectionObserverMock.instances).toHaveLength(1)
    expect(IntersectionObserverMock.instances[0].rootMargin).toBe(
      '18% 0px 18% 0px',
    )
    expect(IntersectionObserverMock.instances[0].thresholds).toEqual([0])
    expect(card).toHaveClass('reveal-pending')
    expect(card).not.toHaveClass('reveal-in')
    expect(card).toHaveAttribute('data-reveal-from', 'bottom')

    act(() => {
      IntersectionObserverMock.instances[0].emit([
        {
          boundingClientRect: makeRect(120),
          isIntersecting: true,
          rootBounds: makeRect(0),
          target: card,
        },
      ])
    })
    expect(card).toHaveClass('reveal-in')
    expect(IntersectionObserverMock.instances[0].unobserve).toHaveBeenCalledWith(card)

    act(() => {
      IntersectionObserverMock.instances[0].emit([
        {
          boundingClientRect: makeRect(-400),
          isIntersecting: false,
          rootBounds: makeRect(0),
          target: card,
        },
      ])
    })
    expect(card).toHaveClass('reveal-in')

    unmount()
    expect(card).not.toHaveClass('reveal-pending', 'reveal-in')
    expect(card).not.toHaveAttribute('data-reveal-from')
    expect(card.style.getPropertyValue('--reveal-delay')).toBe('')
  })

  it('leaves every card fully visible when reduced motion is requested', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    )

    render(<RevealFixture />)
    const card = screen.getByTestId('revealed-card')

    expect(IntersectionObserverMock.instances).toHaveLength(0)
    expect(card).not.toHaveClass('reveal-pending', 'reveal-in')
  })

  it('reveals a pending card before keyboard focus can become invisible', () => {
    const releaseFrames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      releaseFrames.push(callback)
      return releaseFrames.length
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      makeRect(1200, 300),
    )
    render(<RevealFixture />)
    const card = screen.getByTestId('revealed-card')
    const surface = screen.getByTestId('revealed-surface')
    const control = screen.getByRole('button', { name: 'Focus card control' })

    control.focus()

    expect(card).toHaveClass('reveal-in')
    expect(card).not.toHaveClass('reveal-pending')
    expect(surface).toHaveClass('reveal-in')
    expect(surface).not.toHaveClass('reveal-pending')
    expect(control).toHaveClass('reveal-in')
    expect(control).not.toHaveClass('reveal-pending')
    for (const target of [card, surface, control]) {
      expect(target).toHaveClass('reveal-focus-visible')
      expect(IntersectionObserverMock.instances[0].unobserve)
        .toHaveBeenCalledWith(target)
    }

    act(() => {
      for (const callback of releaseFrames) callback(0)
    })
    for (const target of [card, surface, control]) {
      expect(target).not.toHaveClass('reveal-focus-visible')
    }
  })

  it('keeps deep links clear of the fixed header after layout settles', async () => {
    window.history.replaceState(null, '', '#target')
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 100 })
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 1
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const height = this.tagName === 'HEADER' ? 64 : 200
      const top = this.id === 'target' ? 300 : 0

      return makeRect(top, height)
    })

    const { unmount } = render(<HashNavigationFixture />)

    await waitFor(() =>
      expect(scrollTo).toHaveBeenCalledWith({
        behavior: 'auto',
        top: 320,
      }),
    )

    unmount()
  })

  it('scrolls legacy panel hashes to their current carousel target', async () => {
    window.history.replaceState(null, '', '#legacy-target-panel')
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 100 })
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 1
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const height = this.tagName === 'HEADER' ? 64 : 200
      const top = this.id === 'legacy-target' ? 300 : 0

      return makeRect(top, height)
    })

    render(<HashNavigationFixture />)

    await waitFor(() =>
      expect(scrollTo).toHaveBeenCalledWith({
        behavior: 'auto',
        top: 320,
      }),
    )
  })
})
