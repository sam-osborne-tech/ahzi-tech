// @vitest-environment jsdom

import { readFileSync } from 'node:fs'
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContentCarousel } from './content-carousel'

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

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
})

describe('ContentCarousel', () => {
  it('renders one visible slide with a complete accessible picker', () => {
    renderCarousel()

    expect(screen.getByRole('region', { name: 'Sample content' }))
      .toHaveAttribute('aria-roledescription', 'carousel')
    expect(screen.getByRole('tablist', { name: 'Choose a sample content slide' }))
      .toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(items.length)
    expect(screen.getByRole('tab', { name: 'Show Alpha' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tabpanel')).toHaveAttribute('id', 'sample-alpha')
    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(items.length)
    expect(document.getElementById('sample-beta')).toHaveAttribute('hidden')
    expect(screen.getByRole('button', { name: 'Previous sample content slide' }))
      .toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next sample content slide' }))
      .toBeEnabled()
  })

  it('uses a relevant default before applying a direct deep link after mount', async () => {
    const { unmount } = renderCarousel('sample-beta')

    expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    unmount()

    window.history.replaceState(null, '', '#sample-gamma')
    renderCarousel('sample-beta')
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Show Gamma' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    )
  })

  it('moves through finite slides and keeps the URL in sync', async () => {
    const user = userEvent.setup()
    renderCarousel()
    const previous = screen.getByRole('button', { name: 'Previous sample content slide' })
    const next = screen.getByRole('button', { name: 'Next sample content slide' })

    await user.click(next)
    expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(window.location.hash).toBe('#sample-beta')
    expect(screen.getByText('Beta, slide 2 of 3')).toBeInTheDocument()

    await user.click(next)
    expect(screen.getByRole('tab', { name: 'Show Gamma' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(next).toBeDisabled()

    await user.click(previous)
    expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('supports tab picker clicks and arrow, Home, and End keys', async () => {
    const user = userEvent.setup()
    renderCarousel()
    const alpha = screen.getByRole('tab', { name: 'Show Alpha' })
    const beta = screen.getByRole('tab', { name: 'Show Beta' })
    const gamma = screen.getByRole('tab', { name: 'Show Gamma' })

    await user.click(beta)
    expect(beta).toHaveFocus()
    expect(beta).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowRight}')
    expect(gamma).toHaveFocus()
    expect(gamma).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{Home}')
    expect(alpha).toHaveFocus()
    expect(alpha).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{End}')
    expect(gamma).toHaveFocus()
    expect(gamma).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowRight}')
    expect(alpha).toHaveFocus()
    expect(alpha).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowLeft}')
    expect(gamma).toHaveFocus()
    expect(gamma).toHaveAttribute('aria-selected', 'true')
  })

  it('reveals and focuses current and legacy deep links', async () => {
    window.history.replaceState(null, '', '#sample-beta-panel')
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')

    renderCarousel()

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    )
    await waitFor(() => expect(focus).toHaveBeenCalled())
    expect(screen.getByRole('tabpanel')).toHaveAttribute('id', 'sample-beta')
  })

  it('restores linked state on browser navigation', async () => {
    renderCarousel()

    window.history.pushState(null, '', '#sample-gamma-slide')
    window.dispatchEvent(new PopStateEvent('popstate'))

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Show Gamma' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    )

    window.history.pushState(null, '', '#sample')
    window.dispatchEvent(new PopStateEvent('popstate'))

    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Show Alpha' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    )
  })

  it('supports horizontal swipes without hijacking vertical gestures', () => {
    const { container } = renderCarousel()
    const viewport = container.querySelector('.content-carousel__viewport')

    expect(viewport).not.toBeNull()
    fireEvent.touchStart(viewport as Element, {
      touches: [{ clientX: 220, clientY: 90, identifier: 1 }],
    })
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 110, clientY: 94, identifier: 1 }],
    })
    expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    fireEvent.touchStart(viewport as Element, {
      touches: [{ clientX: 110, clientY: 90, identifier: 1 }],
    })
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 100, clientY: 180, identifier: 1 }],
    })
    expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    fireEvent.touchStart(viewport as Element, {
      touches: [
        { clientX: 110, clientY: 90, identifier: 1 },
        { clientX: 120, clientY: 90, identifier: 2 },
      ],
    })
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 230, clientY: 92, identifier: 1 }],
    })
    expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    fireEvent.touchStart(viewport as Element, {
      touches: [{ clientX: 110, clientY: 90, identifier: 1 }],
    })
    fireEvent.touchCancel(viewport as Element)
    fireEvent.touchEnd(viewport as Element, {
      changedTouches: [{ clientX: 230, clientY: 92, identifier: 1 }],
    })
    expect(screen.getByRole('tab', { name: 'Show Beta' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('disables carousel motion when reduced motion is requested', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const reducedMotion = styles.slice(styles.indexOf('@media (prefers-reduced-motion: reduce)'))

    expect(reducedMotion).toContain('.content-carousel__slide')
    expect(reducedMotion).toContain('animation: none')
  })
})
