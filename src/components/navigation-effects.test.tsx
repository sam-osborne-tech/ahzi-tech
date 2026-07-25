// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { siteContent } from '../content/site-content'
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

  constructor(callback: ObserverCallback) {
    this.callback = callback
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
      <section className="arcade-hero">Hero</section>
      <section data-testid="revealed-section">Content</section>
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
  it('reports page progress and marks observed sections as visited', () => {
    const firstSection = siteContent.nav[0]
    const observedSection = document.createElement('section')
    observedSection.id = firstSection.target.slice(1)
    document.body.append(observedSection)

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
    expect(IntersectionObserverMock.instances).toHaveLength(1)

    act(() => {
      IntersectionObserverMock.instances[0].emit([
        { isIntersecting: true, target: observedSection },
      ])
    })

    expect(screen.getByRole('link', { name: firstSection.label })).toHaveAttribute(
      'data-visited',
      'true',
    )
  })

  it('applies direction-aware reveal states and removes them on cleanup', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      bottom: 400,
      height: 300,
      left: 0,
      right: 100,
      toJSON: () => ({}),
      top: 100,
      width: 100,
      x: 0,
      y: 100,
    })

    const { unmount } = render(<RevealFixture />)
    const section = screen.getByTestId('revealed-section')

    expect(IntersectionObserverMock.instances).toHaveLength(2)
    expect(section).toHaveClass('reveal-pending', 'reveal-in')
    expect(section).toHaveAttribute('data-reveal-from', 'bottom')

    act(() => {
      IntersectionObserverMock.instances[1].emit([
        {
          boundingClientRect: makeRect(-400),
          isIntersecting: false,
          rootBounds: makeRect(0),
          target: section,
        },
      ])
    })
    expect(section).not.toHaveClass('reveal-in')
    expect(section).toHaveAttribute('data-reveal-from', 'top')

    act(() => {
      IntersectionObserverMock.instances[0].emit([
        {
          boundingClientRect: makeRect(120),
          isIntersecting: true,
          rootBounds: makeRect(0),
          target: section,
        },
      ])
    })
    expect(section).toHaveClass('reveal-in')
    expect(section).toHaveAttribute('data-reveal-from', 'bottom')

    unmount()
    expect(section).not.toHaveClass('reveal-pending', 'reveal-in')
    expect(section).not.toHaveAttribute('data-reveal-from')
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
