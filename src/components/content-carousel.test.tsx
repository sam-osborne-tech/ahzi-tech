// @vitest-environment jsdom

import { readFileSync } from 'node:fs'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContentCarousel } from './content-carousel'

const { reducedMotionMock } = vi.hoisted(() => ({
  reducedMotionMock: vi.fn(() => false),
}))

vi.mock('../lib/use-hydrated-reduced-motion', () => ({
  useHydratedReducedMotion: reducedMotionMock,
}))

const items = [
  { detail: 'Alpha detail remains in the document.', id: 'sample-alpha', title: 'Alpha' },
  { detail: 'Beta detail remains in the document.', id: 'sample-beta', title: 'Beta' },
  { detail: 'Gamma detail remains in the document.', id: 'sample-gamma', title: 'Gamma' },
] as const

function renderCarousel(initialItemId?: string) {
  return render(
    <ContentCarousel
      ariaLabel="Sample content"
      getItemId={({ id }) => id}
      getItemLabel={({ title }) => title}
      groupId="sample"
      initialItemId={initialItemId}
      items={items}
      renderPanel={({ detail }) => <p>{detail}</p>}
      renderSummary={({ title }) => <span>{title}</span>}
    />,
  )
}

function slide(id: string) {
  const element = document.getElementById(id)
  expect(element).not.toBeNull()
  return element as HTMLElement
}

function expectActive(id: string) {
  expect(slide(id)).toHaveAttribute('data-active', 'true')
  expect(slide(id)).not.toHaveAttribute('aria-hidden')
}

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  vi.useRealTimers()
  reducedMotionMock.mockReturnValue(false)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
})

describe('ContentCarousel', () => {
  it('renders labeled slides with exactly two arrow controls and no index UI', () => {
    const { container } = renderCarousel()
    const carousel = screen.getByRole('region', { name: 'Sample content' })
    const navigation = within(carousel).getByRole('group', {
      name: 'Sample content navigation',
    })

    expect(carousel).toHaveAttribute('aria-roledescription', 'carousel')
    expect(within(navigation).getAllByRole('button')).toHaveLength(2)
    expect(
      within(navigation).getByRole('button', {
        name: 'Previous sample content slide',
      }),
    ).toBeEnabled()
    expect(
      within(navigation).getByRole('button', {
        name: 'Next sample content slide',
      }),
    ).toBeEnabled()
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(container.querySelector('.content-carousel__index')).not.toBeInTheDocument()
    expect(container.querySelector('.content-carousel__status')).not.toBeInTheDocument()
    expect(container.querySelector('.content-carousel__toggle')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Pause automatic sample content rotation',
      }),
    ).toHaveClass('content-carousel__autoplay-control')

    expectActive('sample-alpha')
    expect(slide('sample-alpha')).toHaveAttribute('role', 'group')
    expect(slide('sample-alpha')).toHaveAttribute('aria-roledescription', 'slide')
    expect(slide('sample-alpha')).toHaveAccessibleName('Alpha')
    expect(slide('sample-beta')).toHaveAttribute('aria-hidden', 'true')
    expect(slide('sample-beta')).toHaveAttribute('inert')
  })

  it('uses a relevant default before applying a direct deep link after mount', async () => {
    const { unmount } = renderCarousel('sample-beta')

    expectActive('sample-beta')
    unmount()

    window.history.replaceState(null, '', '#sample-gamma')
    renderCarousel('sample-beta')
    await waitFor(() => expectActive('sample-gamma'))
  })

  it('wraps arrow navigation and keeps the URL and announcement in sync', () => {
    vi.useFakeTimers()
    const { container } = renderCarousel()
    const previous = screen.getByRole('button', {
      name: 'Previous sample content slide',
    })
    const next = screen.getByRole('button', { name: 'Next sample content slide' })

    fireEvent.click(next)
    expectActive('sample-beta')
    expect(window.location.hash).toBe('#sample-beta')
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Beta')

    act(() => {
      vi.advanceTimersByTime(420)
    })
    fireEvent.click(next)
    expectActive('sample-gamma')
    act(() => {
      vi.advanceTimersByTime(420)
    })
    fireEvent.click(next)
    expectActive('sample-alpha')
    act(() => {
      vi.advanceTimersByTime(420)
    })
    fireEvent.click(previous)
    expectActive('sample-gamma')
  })

  it('fades and slides both outgoing and incoming cards in the selected direction', () => {
    vi.useFakeTimers()
    renderCarousel()
    const previous = screen.getByRole('button', {
      name: 'Previous sample content slide',
    })
    const next = screen.getByRole('button', { name: 'Next sample content slide' })

    fireEvent.click(next)
    expect(slide('sample-beta')).toHaveAttribute('data-direction', 'forward')
    expect(slide('sample-alpha')).toHaveAttribute('data-exiting', 'true')
    expect(slide('sample-alpha')).toHaveAttribute('data-direction', 'forward')

    act(() => {
      vi.advanceTimersByTime(420)
    })
    expect(slide('sample-alpha')).not.toHaveAttribute('data-exiting')

    fireEvent.click(previous)
    expect(slide('sample-alpha')).toHaveAttribute('data-direction', 'backward')
    expect(slide('sample-beta')).toHaveAttribute('data-exiting', 'true')
    expect(slide('sample-beta')).toHaveAttribute('data-direction', 'backward')
  })

  it('holds rapid navigation until the current transition finishes', () => {
    vi.useFakeTimers()
    const { container } = renderCarousel()
    const next = screen.getByRole('button', { name: 'Next sample content slide' })

    fireEvent.click(next)
    expect(next).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(next)

    expectActive('sample-beta')
    expect(
      container.querySelectorAll('.content-carousel__slide[data-exiting="true"]'),
    ).toHaveLength(1)
    expect(slide('sample-alpha')).toHaveAttribute('data-exiting', 'true')

    act(() => {
      vi.advanceTimersByTime(420)
    })
    expect(next).not.toHaveAttribute('aria-disabled')
    fireEvent.click(next)
    expectActive('sample-gamma')
  })

  it('advances every three seconds without writing automatic history entries', () => {
    vi.useFakeTimers()
    const pushState = vi.spyOn(window.history, 'pushState')
    renderCarousel()

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expectActive('sample-beta')
    expect(pushState).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(3000)
    })
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expectActive('sample-alpha')
  })

  it('pauses on pointer hover and stops rotation after keyboard focus', () => {
    vi.useFakeTimers()
    const { container } = renderCarousel()
    const carousel = container.querySelector('.content-carousel')
    const next = screen.getByRole('button', { name: 'Next sample content slide' })

    fireEvent.mouseEnter(carousel!)
    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expectActive('sample-alpha')

    fireEvent.mouseLeave(carousel!)
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expectActive('sample-beta')

    fireEvent.focus(next)
    fireEvent.blur(next)
    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expectActive('sample-beta')
  })

  it('provides a keyboard-visible pause and resume control without adding an index', () => {
    vi.useFakeTimers()
    renderCarousel()
    const pause = screen.getByRole('button', {
      name: 'Pause automatic sample content rotation',
    })

    pause.focus()
    fireEvent.click(pause)
    expect(
      screen.getByRole('button', {
        name: 'Resume automatic sample content rotation',
      }),
    ).toHaveFocus()
    fireEvent.blur(pause)

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expectActive('sample-alpha')

    fireEvent.click(pause)
    fireEvent.blur(pause)
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expectActive('sample-beta')
  })

  it('supports Arrow, Home, and End keys while preserving arrow focus', () => {
    vi.useFakeTimers()
    renderCarousel()
    const next = screen.getByRole('button', { name: 'Next sample content slide' })

    next.focus()
    fireEvent.keyDown(next, { key: 'ArrowRight' })
    expectActive('sample-beta')
    expect(next).toHaveFocus()

    act(() => {
      vi.advanceTimersByTime(420)
    })
    fireEvent.keyDown(next, { key: 'ArrowLeft' })
    expectActive('sample-alpha')
    expect(next).toHaveFocus()

    act(() => {
      vi.advanceTimersByTime(420)
    })
    fireEvent.keyDown(next, { key: 'End' })
    expectActive('sample-gamma')
    act(() => {
      vi.advanceTimersByTime(420)
    })
    fireEvent.keyDown(next, { key: 'Home' })
    expectActive('sample-alpha')
  })

  it('never changes vertical page position on mount or automatic rotation', () => {
    vi.useFakeTimers()
    const windowScrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(
      () => undefined,
    )
    const scrollIntoView = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    })
    renderCarousel('sample-gamma')

    act(() => {
      vi.advanceTimersByTime(6000)
    })

    expect(windowScrollTo).not.toHaveBeenCalled()
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('preserves a route-selected slide until most of its carousel enters the viewport', () => {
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
    renderCarousel('sample-gamma')

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expectActive('sample-gamma')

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
    expectActive('sample-gamma')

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
    expectActive('sample-alpha')
    expect(observe).toHaveBeenCalled()
    expect(disconnect).not.toHaveBeenCalled()
  })

  it('reveals and focuses current and legacy deep links', async () => {
    window.history.replaceState(null, '', '#sample-beta-panel')
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')

    renderCarousel()

    await waitFor(() => expectActive('sample-beta'))
    await waitFor(() => expect(focus).toHaveBeenCalled())
    expect(slide('sample-beta')).toHaveFocus()
  })

  it('restores linked state on browser navigation', async () => {
    renderCarousel()

    window.history.pushState(null, '', '#sample-gamma-slide')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await waitFor(() => expectActive('sample-gamma'))

    window.history.pushState(null, '', '#sample')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await waitFor(() => expectActive('sample-alpha'))
  })

  it('supports horizontal swipes without hijacking vertical gestures', () => {
    const { container } = renderCarousel()
    const viewport = container.querySelector('.content-carousel__viewport')

    fireEvent.touchStart(viewport as Element, {
      touches: [{ clientX: 220, clientY: 90, identifier: 1 }],
    })
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 110, clientY: 94, identifier: 1 }],
    })
    expectActive('sample-beta')

    fireEvent.touchStart(viewport as Element, {
      touches: [{ clientX: 110, clientY: 90, identifier: 1 }],
    })
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 100, clientY: 180, identifier: 1 }],
    })
    expectActive('sample-beta')

    fireEvent.touchStart(viewport as Element, {
      touches: [
        { clientX: 110, clientY: 90, identifier: 1 },
        { clientX: 120, clientY: 90, identifier: 2 },
      ],
    })
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 230, clientY: 92, identifier: 1 }],
    })
    expectActive('sample-beta')

    fireEvent.touchStart(viewport as Element, {
      touches: [{ clientX: 110, clientY: 90, identifier: 1 }],
    })
    fireEvent.touchCancel(viewport as Element)
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 230, clientY: 92, identifier: 1 }],
    })
    expectActive('sample-beta')
  })

  it('disables autoplay and outgoing motion when reduced motion is requested', async () => {
    vi.useFakeTimers()
    reducedMotionMock.mockReturnValue(true)
    renderCarousel()

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expectActive('sample-alpha')

    fireEvent.click(
      screen.getByRole('button', { name: 'Next sample content slide' }),
    )
    expectActive('sample-beta')
    expect(slide('sample-alpha')).not.toHaveAttribute('data-exiting')
  })

  it('clears an outgoing card if reduced motion is enabled mid-transition', () => {
    const { rerender } = renderCarousel()

    fireEvent.click(
      screen.getByRole('button', { name: 'Next sample content slide' }),
    )
    expect(slide('sample-alpha')).toHaveAttribute('data-exiting', 'true')

    reducedMotionMock.mockReturnValue(true)
    rerender(
      <ContentCarousel
        ariaLabel="Sample content"
        getItemId={({ id }) => id}
        getItemLabel={({ title }) => title}
        groupId="sample"
        items={items}
        renderPanel={({ detail }) => <p>{detail}</p>}
        renderSummary={({ title }) => <span>{title}</span>}
      />,
    )

    expect(slide('sample-alpha')).not.toHaveAttribute('data-exiting')
  })

  it('defines mirrored fade and slide motion with a reduced-motion override', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const reducedMotion = styles.slice(styles.indexOf('@media (prefers-reduced-motion: reduce)'))

    expect(styles).toContain('@keyframes carousel-enter-forward')
    expect(styles).toContain('@keyframes carousel-exit-forward')
    expect(styles).toContain('@keyframes carousel-enter-backward')
    expect(styles).toContain('@keyframes carousel-exit-backward')
    expect(styles).toContain('transform: translateX(28px)')
    expect(styles).toContain('transform: translateX(-28px)')
    expect(styles).not.toContain('rotateY')
    expect(styles).toContain('overflow: clip')
    expect(styles).toContain('backwards')
    expect(styles).toContain('forwards')
    expect(reducedMotion).toContain('.content-carousel__slide[data-exiting="true"]')
    expect(reducedMotion).toContain('animation: none')
    expect(reducedMotion).toContain('transform: none')
  })

  it('overlays every slide so rotation preserves downstream layout', () => {
    const styles = readFileSync('src/index.css', 'utf8')

    expect(styles).toContain('.content-carousel__viewport {\n  display: grid;')
    expect(styles).toContain('grid-area: 1 / 1;')
    expect(styles).toContain('.content-carousel__slide[data-active="true"]')
    expect(styles).toContain('.content-carousel__slide[data-exiting="true"]')
  })
})
