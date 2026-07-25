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

    expect(markup.match(/role="tab"/g)).toHaveLength(
      siteContent.agentCatalog.items.length,
    )
    expect(markup.match(/aria-controls="agent-[^"]+"/g)).toHaveLength(
      siteContent.agentCatalog.items.length,
    )
    expect(markup.match(/aria-selected="true"/g)).toHaveLength(1)
    expect(markup).toContain('aria-roledescription="carousel"')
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

    expect(
      screen.getByRole('tab', { name: 'Show Revenue and account preparation agent' }),
    ).toHaveAttribute('aria-selected', 'true')
  })

  it('keeps filter and wrapping carousel state in sync', async () => {
    const user = userEvent.setup()
    render(<AgentCatalog />)
    const serviceAgent = siteContent.agentCatalog.items[0]

    expect(screen.getByRole('tab', { name: `Show ${serviceAgent.title}` }))
      .toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('button', { name: 'Product' }))
    await waitFor(() =>
      expect(screen.queryByText(serviceAgent.title)).not.toBeInTheDocument(),
    )
    expect(window.location.hash).toBe('#agent-catalog')

    const productAgents = siteContent.agentCatalog.items.filter(
      ({ businessFunction }) => businessFunction === 'Product',
    )
    const first = screen.getByRole('tab', { name: `Show ${productAgents[0].title}` })
    const second = screen.getByRole('tab', { name: `Show ${productAgents[1].title}` })
    const previous = screen.getByRole('button', { name: 'Previous agent catalog slide' })
    const next = screen.getByRole('button', { name: 'Next agent catalog slide' })

    expect(screen.getAllByRole('tab')).toHaveLength(productAgents.length)
    expect(first).toHaveAttribute('aria-selected', 'true')
    expect(previous).toBeEnabled()
    await user.click(next)
    expect(first).toHaveAttribute('aria-selected', 'false')
    expect(second).toHaveAttribute('aria-selected', 'true')
    expect(next).toBeEnabled()
    await user.click(next)
    expect(first).toHaveAttribute('aria-selected', 'true')
  })
})
