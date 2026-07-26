// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { siteContent } from '../content/site-content'
import { WorkflowGallery } from './workflow-gallery'

afterEach(cleanup)

describe('workflow gallery', () => {
  it('shows every workflow at once with its own concrete steps', () => {
    render(<WorkflowGallery />)

    for (const useCase of siteContent.useCases.items) {
      expect(
        screen.getByRole('heading', { level: 3, name: useCase.title }),
      ).toBeInTheDocument()
      const steps = screen.getByRole('list', { name: `${useCase.title} steps` })
      const items = within(steps).getAllByRole('listitem')

      expect(items).toHaveLength(useCase.flow.length)
      useCase.flow.forEach((step, index) => {
        expect(items[index]).toHaveTextContent(step)
      })
    }
  })

  it('draws the shared stage shape once instead of per workflow', () => {
    const { container } = render(<WorkflowGallery />)

    expect(container.querySelectorAll('.flow-diagram')).toHaveLength(1)
    expect(
      screen.getByRole('list', { name: 'Stages every workflow runs' }),
    ).toBeInTheDocument()
    expect(screen.getByText(siteContent.useCases.stagesNote)).toBeInTheDocument()

    // The workflow cards carry text steps, never a second copy of the drawing.
    for (const card of container.querySelectorAll('.workflow-card')) {
      expect(card.querySelector('.flow-diagram')).toBeNull()
      expect(card.querySelector('.workflow-steps')).not.toBeNull()
    }
  })

  it('adds no imagery while replacement photography is pending', () => {
    const { container } = render(<WorkflowGallery />)
    const backgrounds = container.querySelectorAll('.section-photo img')

    // Only the section backdrop, which follows the existing asset convention.
    expect(backgrounds).toHaveLength(1)
    expect(container.querySelectorAll('.inset-photo')).toHaveLength(0)
    for (const image of container.querySelectorAll('img')) {
      expect(image.getAttribute('src')).toMatch(/^\/photos\//)
    }
  })

  it('replaces the picker controls with plain readable cards', () => {
    render(<WorkflowGallery />)

    expect(screen.queryAllByRole('tab')).toHaveLength(0)
    expect(screen.queryAllByRole('tablist')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /^Filter/ })).not.toBeInTheDocument()
    expect(document.querySelector('[aria-pressed]')).not.toBeInTheDocument()
    expect(document.querySelector('[aria-roledescription="carousel"]')).not.toBeInTheDocument()
  })

  it('keeps every depth field in the served HTML while collapsed', () => {
    const markup = renderToStaticMarkup(<WorkflowGallery />)

    for (const useCase of siteContent.useCases.items) {
      expect(markup).toContain(useCase.startingState)
      expect(markup).toContain(useCase.exceptionPath)
      expect(markup).toContain(useCase.decisionEvidence)
    }
    expect(markup.match(/aria-expanded="false"/g)).toHaveLength(
      siteContent.useCases.items.length,
    )
    expect(markup).toContain('inert=""')
  })

  it('opens one workflow disclosure without disturbing the others', async () => {
    const user = userEvent.setup()
    render(<WorkflowGallery />)

    const triggers = screen.getAllByRole('button', { name: /Inside this workflow/ })
    expect(triggers).toHaveLength(siteContent.useCases.items.length)

    await user.click(triggers[0])

    expect(triggers[0]).toHaveAttribute('aria-expanded', 'true')
    expect(triggers[0].closest('.disclosure')).toHaveAttribute('data-open', 'true')
    for (const trigger of triggers.slice(1)) {
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    }

    const panel = document.getElementById(
      triggers[0].getAttribute('aria-controls') ?? '',
    )
    expect(panel).not.toBeNull()
    expect(panel).not.toHaveAttribute('inert')
    expect(panel).toHaveTextContent(siteContent.useCases.items[0].systemMap)

    await user.click(triggers[0])
    expect(triggers[0]).toHaveAttribute('aria-expanded', 'false')
    expect(panel).toHaveAttribute('inert')
  })
})
