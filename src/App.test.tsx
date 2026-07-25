// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

function itemForId<T extends { id: string }>(
  items: readonly T[],
  id: string | undefined,
) {
  return items.find((item) => item.id === id) ?? items[0]
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.history.replaceState(null, '', '/')
  window.sessionStorage.clear()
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
    ({ booking, hero, offeringId, path }) => {
      window.history.replaceState(null, '', path)
      render(<App />)

      const offering = itemForId(siteContent.offerings.items, offeringId)
      const offeringCta = {
        label: booking.ctaLabel.replace(/^Book /, 'Continue to '),
        target: '#schedule',
      }

      expect(screen.getByRole('heading', { level: 1, name: hero.title })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: booking.title })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: booking.ctaLabel })).toHaveAttribute(
        'href',
        siteContent.booking.bookingUrl,
      )
      expect(document.getElementById(offering.id)).toHaveAttribute(
        'data-active',
        'true',
      )
      expect(screen.getByRole('link', { name: offeringCta.label })).toHaveAttribute(
        'href',
        offeringCta.target,
      )
      expect(
        screen.queryByRole('heading', { name: siteContent.agentCatalog.heading.title }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: siteContent.agentLab.heading.title }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: siteContent.useCases.heading.title }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: siteContent.engagement.heading.title }),
      ).not.toBeInTheDocument()
    },
  )

  it('advances the focused offering to scheduling and preserves other offering routes', () => {
    vi.useFakeTimers()
    const focusedPage = itemForId(landingPages, 'field-service-operations')
    const alternateOffering = itemForId(
      siteContent.offerings.items,
      'offering-embedded-copilot',
    )

    render(<App pathname={focusedPage.path} />)

    expect(
      screen.getByRole('link', {
        name: focusedPage.booking.ctaLabel.replace(/^Book /, 'Continue to '),
      }),
    ).toHaveAttribute('href', '#schedule')

    const initialIndex = siteContent.offerings.items.findIndex(
      ({ id }) => id === focusedPage.offeringId,
    )
    const alternateIndex = siteContent.offerings.items.findIndex(
      ({ id }) => id === alternateOffering.id,
    )
    const stepCount =
      (alternateIndex - initialIndex + siteContent.offerings.items.length) %
      siteContent.offerings.items.length
    const next = screen.getByRole('button', { name: 'Next ahzi offerings slide' })
    for (let step = 0; step < stepCount; step += 1) {
      fireEvent.click(next)
      act(() => {
        vi.advanceTimersByTime(420)
      })
    }

    expect(document.getElementById(alternateOffering.id)).toHaveAttribute(
      'data-active',
      'true',
    )
    expect(
      screen.getByRole('link', { name: alternateOffering.cta.label }),
    ).toHaveAttribute('href', alternateOffering.cta.target)
  })

  it('keeps the offering detail focused on delivery instead of repeating the setup', () => {
    render(<App />)

    const panel = document.getElementById('offering-workflow-selection')
    expect(panel).not.toBeNull()
    const panelView = within(panel as HTMLElement)

    expect(panelView.getByText('Best fit')).toBeInTheDocument()
    expect(panelView.getByText('What Ahzi builds')).toBeInTheDocument()
    expect(panelView.getByText('Systems and data')).toBeInTheDocument()
    expect(panelView.getByText('Ownership and controls')).toBeInTheDocument()
    expect(panelView.queryByText('Problem')).not.toBeInTheDocument()
    expect(panelView.queryByText('Next decision')).not.toBeInTheDocument()
  })

  it('keeps focused navigation aligned with the streamlined funnel', () => {
    render(<App pathname="/business-ai-harness/" />)

    const navigation = screen.getByRole('navigation', { name: 'Primary' })
    expect(
      within(navigation).queryByRole('link', { name: 'Agents' }),
    ).not.toBeInTheDocument()
    expect(
      within(navigation).queryByRole('link', { name: 'Agent Lab' }),
    ).not.toBeInTheDocument()
    expect(
      within(navigation).getByRole('link', { name: 'Offerings' }),
    ).toHaveAttribute('href', '#offerings')
  })

  it.each(['/', '/business-ai-harness/'])(
    'exposes complete page landmarks and a working skip link on %s',
    (pathname) => {
      render(<App pathname={pathname} />)

      expect(screen.getByRole('banner')).toBeInTheDocument()
      expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
      expect(screen.getByRole('contentinfo')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Skip to main content' }))
        .toHaveAttribute('href', '#main-content')
    },
  )

  it('carries a completed readiness result into the prepared lead draft and clears it on reset', async () => {
    let currentTime = 0
    const user = userEvent.setup()

    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    render(<App />)
    const readinessSection = document.getElementById('readiness')
    const contactSection = document.getElementById('contact')

    expect(readinessSection).not.toBeNull()
    expect(contactSection).not.toBeNull()

    const readinessView = within(readinessSection as HTMLElement)
    const contactView = within(contactSection as HTMLElement)

    for (const question of readinessQuestions) {
      await user.click(
        readinessView.getByRole('radio', { name: question.options[2].label }),
      )
    }

    expect(
      await contactView.findByText('Readiness result: 10/10.'),
    ).toBeInTheDocument()
    expect(readinessView.getByText('Readiness score 10/10')).toBeInTheDocument()

    await user.type(contactView.getByLabelText(/^Name/), 'Jordan Lee')
    await user.type(
      contactView.getByLabelText(/^Work email/),
      'jordan@example.com',
    )
    await user.selectOptions(
      contactView.getByLabelText(/^Current system/),
      systemOptions[0],
    )
    await user.type(
      contactView.getByLabelText(/^Workflow to review/),
      'Review incoming service requests and route approved work.',
    )
    await user.selectOptions(
      contactView.getByLabelText(/^Timing/),
      timingOptions[0],
    )

    currentTime = 2_000
    await user.click(
      contactView.getByRole('button', { name: 'Prepare my review request' }),
    )

    await waitFor(() => expect(prepareLeadDraftMock).toHaveBeenCalledTimes(1))

    const preparedMailTo = prepareLeadDraftMock.mock.calls[0][0]
    const preparedBody = new URL(preparedMailTo).searchParams.get('body')

    expect(preparedBody).toContain('Workflow readiness:')
    expect(preparedBody).toContain('Score: 10/10')
    expect(preparedBody).toContain('Result: Ready for a workflow review')
    expect(preparedBody).toContain('Focus items: None from the assessment')

    await user.click(readinessView.getByRole('button', { name: 'Reset' }))

    await waitFor(() => {
      expect(
        contactView.queryByText('Readiness result: 10/10.'),
      ).not.toBeInTheDocument()
      expect(
        readinessView.queryByText('Readiness score 10/10'),
      ).not.toBeInTheDocument()
    })

    await user.click(
      contactView.getByRole('button', { name: 'Prepare my review request' }),
    )

    await waitFor(() => expect(prepareLeadDraftMock).toHaveBeenCalledTimes(2))

    const resetMailTo = prepareLeadDraftMock.mock.calls[1][0]
    const resetBody = new URL(resetMailTo).searchParams.get('body')

    expect(resetBody).not.toContain('Workflow readiness:')
    expect(resetBody).not.toContain('Score: 10/10')
  }, 10_000)

  it('keeps sanitized first-touch campaign context after internal navigation', async () => {
    let currentTime = 0
    const user = userEvent.setup()

    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    window.history.replaceState(
      null,
      '',
      '/?utm_source=linkedin&utm_medium=organic&utm_campaign=decision-makers&utm_content=private',
    )
    render(<App />)

    const rawFirstTouch = window.sessionStorage.getItem(
      'ahzi.first-touch-attribution.v1',
    )
    expect(rawFirstTouch).not.toBeNull()
    expect(rawFirstTouch).not.toContain('utm_content')
    expect(rawFirstTouch).not.toContain('private')
    expect(JSON.parse(rawFirstTouch ?? '{}')).toEqual({
      campaign: {
        utm_campaign: 'decision-makers',
        utm_medium: 'organic',
        utm_source: 'linkedin',
      },
      landingPage: '/',
    })

    cleanup()

    window.history.replaceState(null, '', '/business-ai-harness/#contact')
    render(<App />)

    const contactSection = document.getElementById('contact')
    expect(contactSection).not.toBeNull()
    const contactView = within(contactSection as HTMLElement)

    await user.type(contactView.getByLabelText(/^Name/), 'Jordan Lee')
    await user.type(
      contactView.getByLabelText(/^Work email/),
      'jordan@example.com',
    )
    await user.selectOptions(
      contactView.getByLabelText(/^Current system/),
      systemOptions[0],
    )
    await user.type(
      contactView.getByLabelText(/^Workflow to review/),
      'Build a controlled business AI harness for our service operations.',
    )
    await user.selectOptions(
      contactView.getByLabelText(/^Timing/),
      timingOptions[0],
    )

    currentTime = 2_000
    await user.click(
      contactView.getByRole('button', { name: 'Prepare my review request' }),
    )
    await waitFor(() => expect(prepareLeadDraftMock).toHaveBeenCalledTimes(1))

    const mailTo = prepareLeadDraftMock.mock.calls[0][0]
    const body = new URL(mailTo).searchParams.get('body')

    expect(body).toContain('utm_source: linkedin')
    expect(body).toContain('utm_medium: organic')
    expect(body).toContain('utm_campaign: decision-makers')
    expect(body).toContain('Landing page: /')
    expect(body).not.toContain('utm_content')
    expect(body).not.toContain('private')
  }, 10_000)
})
