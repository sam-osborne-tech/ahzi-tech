// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { siteContent } from '../content/site-content'
import { AgentCatalog } from './agent-catalog'
import { filterAgentPatterns } from './agent-catalog-model'

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
})

describe('AgentCatalog', () => {
  it('renders every buildable pattern in an accessible carousel', () => {
    const markup = renderToStaticMarkup(<AgentCatalog />)

    expect(markup.match(/aria-roledescription="slide"/g)).toHaveLength(
      siteContent.agentCatalog.items.length,
    )
    expect(markup.match(/data-active="true"/g)).toHaveLength(1)
    expect(markup).toContain('aria-roledescription="carousel"')
    expect(markup).not.toContain('role="tab"')
    expect(markup).not.toContain('role="tablist"')
    expect(markup).not.toContain('aria-controls="agent-')
    expect(markup).toContain('aria-pressed="true"')
    expect(markup).toContain('role="group"')
    expect(markup).toContain('aria-live="polite"')
    expect(markup).toContain('Trigger')
    expect(markup).toContain('Reads')
    expect(markup).toContain('Actions')
    expect(markup).toContain('Writes')
    expect(markup).toContain('Human gate')
    expect(markup).toContain('Proof')
  })

  it('filters patterns by a useful business function', () => {
    const revenuePatterns = filterAgentPatterns(siteContent.agentCatalog.items, 'Revenue')
    const allPatterns = filterAgentPatterns(siteContent.agentCatalog.items, 'All')

    expect(revenuePatterns.length).toBeGreaterThan(0)
    expect(revenuePatterns.every(({ businessFunction }) => businessFunction === 'Revenue')).toBe(true)
    expect(allPatterns).toHaveLength(siteContent.agentCatalog.items.length)
  })

  it('opens the route-relevant agent when supplied', () => {
    render(<AgentCatalog initialAgentId="revenue-account-prep" />)

    expect(document.getElementById('agent-revenue-account-prep')).toHaveAttribute(
      'data-active',
      'true',
    )
  })

  it('keeps filter and wrapping carousel state in sync', async () => {
    const user = userEvent.setup()
    render(<AgentCatalog />)
    const serviceAgent = siteContent.agentCatalog.items[0]

    expect(document.getElementById(`agent-${serviceAgent.id}`)).toHaveAttribute(
      'data-active',
      'true',
    )

    await user.click(screen.getByRole('button', { name: 'Product' }))
    await waitFor(() =>
      expect(screen.queryByText(serviceAgent.title)).not.toBeInTheDocument(),
    )
    expect(window.location.hash).toBe('#agent-catalog')

    const productAgents = siteContent.agentCatalog.items.filter(
      ({ businessFunction }) => businessFunction === 'Product',
    )
    const first = document.getElementById(`agent-${productAgents[0].id}`)
    const second = document.getElementById(`agent-${productAgents[1].id}`)
    const previous = screen.getByRole('button', { name: 'Previous agent catalog slide' })
    const next = screen.getByRole('button', { name: 'Next agent catalog slide' })

    expect(document.querySelectorAll('#agent-catalog [aria-roledescription="slide"]'))
      .toHaveLength(productAgents.length)
    expect(first).toHaveAttribute('data-active', 'true')
    expect(previous).toBeEnabled()
    await user.click(next)
    expect(first).toHaveAttribute('data-active', 'false')
    expect(second).toHaveAttribute('data-active', 'true')
    expect(next).toBeEnabled()
    await waitFor(() => expect(next).not.toHaveAttribute('aria-disabled'))
    await user.click(next)
    expect(first).toHaveAttribute('data-active', 'true')
  })
})
