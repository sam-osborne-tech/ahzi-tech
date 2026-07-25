// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { landingPages } from './content/landing-content'
import { siteContent } from './content/site-content'
import { systemOptions, timingOptions } from './lib/lead-intake'
import { readinessQuestions } from './lib/workflow-readiness'

const { prepareLeadDraftMock } = vi.hoisted(() => ({
  prepareLeadDraftMock: vi.fn((mailTo: string) => Boolean(mailTo)),
}))

vi.mock('./components/scroll-progress', () => ({
  ScrollProgress: () => null,
}))

vi.mock('./components/use-protected-contact', () => ({
  useProtectedContact: () => ({
    contactNotice: '',
    prepareLeadDraft: prepareLeadDraftMock,
  }),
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
  prepareLeadDraftMock.mockReset()
  prepareLeadDraftMock.mockReturnValue(true)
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
    expect(screen.getByRole('link', { name: 'Ahzi home' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it.each(landingPages)(
    'forwards every configured default on $path',
    ({ agentLabScenarioId, booking, carouselDefaults, hero, path }) => {
      window.history.replaceState(null, '', path)
      render(<App />)

      const scenario = itemForId(siteContent.agentLab.scenarios, agentLabScenarioId)
      const offering = itemForId(siteContent.offerings.items, carouselDefaults.offeringId)
      const agent = itemForId(siteContent.agentCatalog.items, carouselDefaults.agentId)
      const useCase = itemForId(siteContent.useCases.items, carouselDefaults.useCaseId)

      expect(screen.getByRole('heading', { level: 1, name: hero.title })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: booking.title })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: booking.ctaLabel })).toHaveAttribute(
        'href',
        siteContent.booking.bookingUrl,
      )
      expect(selectedTabText('Agent scenarios')).toContain(scenario.label)
      expect(selectedTabText('Choose a ahzi offerings slide')).toContain(offering.title)
      expect(selectedTabText('Choose a agent catalog slide')).toContain(agent.title)
      expect(selectedTabText('Choose a workflow walkthroughs slide')).toContain(useCase.title)
    },
  )

  it('carries a completed readiness result into the prepared lead draft and clears it on reset', async () => {
    let currentTime = 0

    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    render(<App />)

    for (const question of readinessQuestions) {
      fireEvent.click(
        screen.getByRole('radio', { name: question.options[2].label }),
      )
    }

    expect(
      await screen.findByText('Readiness result: 10/10.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Readiness score 10/10')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/^Name/), {
      target: { value: 'Jordan Lee' },
    })
    fireEvent.change(screen.getByLabelText(/^Work email/), {
      target: { value: 'jordan@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/^Current system/), {
      target: { value: systemOptions[0] },
    })
    fireEvent.change(screen.getByLabelText(/^Workflow to review/), {
      target: {
        value: 'Review incoming service requests and route approved work.',
      },
    })
    fireEvent.change(screen.getByLabelText(/^Timing/), {
      target: { value: timingOptions[0] },
    })

    currentTime = 2_000
    fireEvent.click(
      screen.getByRole('button', { name: 'Prepare my review request' }),
    )

    await waitFor(() => expect(prepareLeadDraftMock).toHaveBeenCalledTimes(1))

    const preparedMailTo = prepareLeadDraftMock.mock.calls[0][0]
    const preparedBody = new URL(preparedMailTo).searchParams.get('body')

    expect(preparedBody).toContain('Workflow readiness:')
    expect(preparedBody).toContain('Score: 10/10')
    expect(preparedBody).toContain('Result: Ready for a workflow review')
    expect(preparedBody).toContain('Focus items: None from the assessment')

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))

    await waitFor(() => {
      expect(
        screen.queryByText('Readiness result: 10/10.'),
      ).not.toBeInTheDocument()
      expect(screen.queryByText('Readiness score 10/10')).not.toBeInTheDocument()
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'Prepare my review request' }),
    )

    await waitFor(() => expect(prepareLeadDraftMock).toHaveBeenCalledTimes(2))

    const resetMailTo = prepareLeadDraftMock.mock.calls[1][0]
    const resetBody = new URL(resetMailTo).searchParams.get('body')

    expect(resetBody).not.toContain('Workflow readiness:')
    expect(resetBody).not.toContain('Score: 10/10')
  }, 15_000)
})
