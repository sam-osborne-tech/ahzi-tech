// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { landingPages } from './content/landing-content'
import { siteContent } from './content/site-content'

vi.mock('./components/scroll-progress', () => ({
  ScrollProgress: () => null,
}))

vi.mock('./components/use-section-reveals', () => ({
  useSectionReveals: () => undefined,
}))

vi.mock('./components/use-stable-hash-navigation', () => ({
  useStableHashNavigation: () => undefined,
}))

function selectedTabText(tablistName: string) {
  const selected = within(screen.getByRole('tablist', { name: tablistName }))
    .getAllByRole('tab')
    .find((tab) => tab.getAttribute('aria-selected') === 'true')

  expect(selected).toBeDefined()
  return selected?.textContent ?? ''
}

function itemForId<T extends { id: string }>(
  items: readonly T[],
  id: string | undefined,
) {
  return items.find((item) => item.id === id) ?? items[0]
}

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
})

describe('focused route integration', () => {
  it('keeps primary section links available at the desktop breakpoint', () => {
    render(<App />)

    const navigation = screen.getByRole('navigation', { name: 'Primary' })

    expect(navigation).toHaveClass('lg:flex')
    expect(within(navigation).getAllByRole('link')).toHaveLength(
      siteContent.nav.filter(({ target }) => target !== '#schedule').length,
    )
    expect(screen.getByRole('link', { name: 'Book a review' })).toHaveAttribute(
      'href',
      '#schedule',
    )
  })

  it.each(landingPages)(
    'forwards every configured default on $path',
    ({ agentLabScenarioId, carouselDefaults, hero, path }) => {
      window.history.replaceState(null, '', path)
      render(<App />)

      const scenario = itemForId(siteContent.agentLab.scenarios, agentLabScenarioId)
      const offering = itemForId(siteContent.offerings.items, carouselDefaults.offeringId)
      const agent = itemForId(siteContent.agentCatalog.items, carouselDefaults.agentId)
      const useCase = itemForId(siteContent.useCases.items, carouselDefaults.useCaseId)

      expect(screen.getByRole('heading', { level: 1, name: hero.title })).toBeInTheDocument()
      expect(selectedTabText('Agent scenarios')).toContain(scenario.label)
      expect(selectedTabText('Choose a ahzi offerings slide')).toContain(offering.title)
      expect(selectedTabText('Choose a agent catalog slide')).toContain(agent.title)
      expect(selectedTabText('Choose a workflow walkthroughs slide')).toContain(useCase.title)
    },
  )
})
