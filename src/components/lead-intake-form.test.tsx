// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LeadIntakeForm } from './lead-intake-form'

const readinessResult = {
  band: 'review-ready' as const,
  focus: [],
  score: 10,
  title: 'Ready for a workflow review',
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('LeadIntakeForm', () => {
  it('renders an accessible, low-friction qualification form', () => {
    const markup = renderToStaticMarkup(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={() => true}
        readinessResult={readinessResult}
      />,
    )

    expect(markup).toContain('<form')
    expect(markup).toContain('Share the workflow context')
    expect(markup).toContain('for="lead-name"')
    expect(markup).toContain('name="email"')
    expect(markup).toContain('name="system"')
    expect(markup).toContain('name="workflow"')
    expect(markup).toContain('name="timing"')
    expect(markup).toContain('type="submit"')
    expect(markup).toContain('Sanitized campaign')
    expect(markup).toContain('is added to that draft')
    expect(markup).toContain('no third-party form or analytics scripts')
    expect(markup).toContain('Readiness result: 10/10.')
    expect(markup).toContain('It will be included in your email draft')
  })

  it('keeps the spam trap out of the accessibility tree', () => {
    render(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={() => true}
        readinessResult={readinessResult}
      />,
    )

    const honeypot = document.getElementById('lead-website')
    expect(honeypot).toBeInTheDocument()
    expect(honeypot?.closest('[hidden]')).toHaveAttribute('aria-hidden', 'true')
    expect(
      screen.queryByRole('textbox', { name: 'Website' }),
    ).not.toBeInTheDocument()
  })

  it('uses one precise retry alert when protected draft preparation is blocked', async () => {
    let currentTime = 0
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    const user = userEvent.setup()

    render(
      <LeadIntakeForm
        blockedNotice="Give the page a moment, then use the contact button again."
        formTitle="Share the workflow context"
        onPrepareDraft={() => false}
        readinessResult={readinessResult}
      />,
    )

    await user.type(screen.getByLabelText(/^Name/), 'Website QA')
    await user.type(screen.getByLabelText(/^Work email/), 'qa@ahzi.tech')
    await user.selectOptions(
      screen.getByLabelText(/^Current system/),
      'Salesforce or another CRM',
    )
    await user.type(
      screen.getByLabelText(/^Workflow to review/),
      'Review a governed service triage workflow with an accountable owner.',
    )
    await user.selectOptions(
      screen.getByLabelText(/^Timing/),
      'Ready to scope now',
    )

    currentTime = 2_000
    await user.click(
      screen.getByRole('button', { name: 'Prepare my review request' }),
    )

    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toHaveTextContent(
      'Give the page a moment, then use the contact button again.',
    )
    expect(screen.queryByText(/email draft did not open/i)).not.toBeInTheDocument()
  })
})
