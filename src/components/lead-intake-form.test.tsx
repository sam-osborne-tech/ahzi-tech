// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LeadSubmissionOutcome } from '../lib/lead-submission'
import { startTrustedInteractionWatch } from '../lib/trusted-interaction'
import { LeadIntakeForm } from './lead-intake-form'

const { submitLeadMock } = vi.hoisted(() => ({
  submitLeadMock: vi.fn<() => Promise<LeadSubmissionOutcome>>(),
}))

vi.mock('../lib/lead-submission', () => ({
  submitLead: submitLeadMock,
}))

beforeEach(() => {
  submitLeadMock.mockReset()
  submitLeadMock.mockResolvedValue({ status: 'sent' })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/**
 * Starts the real trusted-interaction watcher and feeds it a trusted event, which is
 * the only thing that lets the form reach the network. `isTrusted` cannot be forged
 * on a synthetic event, so the listener is captured and invoked directly.
 */
function grantTrustedInteraction() {
  let clickListener: EventListener | undefined
  const nativeAddEventListener = window.addEventListener.bind(window)
  let currentTime = 0

  vi.spyOn(window.performance, 'now').mockImplementation(() => currentTime)
  vi.spyOn(window, 'addEventListener').mockImplementation((type, listener, options) => {
    if (type === 'click') clickListener = listener as EventListener
    nativeAddEventListener(type, listener, options)
  })

  const stop = startTrustedInteractionWatch()
  currentTime = 1_000
  clickListener?.({ isTrusted: true } as Event)
  return stop
}

async function fillValidLead() {
  const user = userEvent.setup()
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
  await user.selectOptions(screen.getByLabelText(/^Timing/), 'Ready to scope now')
  return user
}

describe('LeadIntakeForm', () => {
  it('renders an accessible, low-friction qualification form', () => {
    const markup = renderToStaticMarkup(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={() => true}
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
    expect(markup).toContain('go directly to Ahzi')
    expect(markup).toContain('no third-party form service or analytics scripts')
  })

  it('keeps the spam trap out of the accessibility tree', () => {
    render(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={() => true}
      />,
    )

    const honeypot = document.getElementById('lead-website')
    expect(honeypot).toBeInTheDocument()
    expect(honeypot?.closest('[hidden]')).toHaveAttribute('aria-hidden', 'true')
    expect(
      screen.queryByRole('textbox', { name: 'Website' }),
    ).not.toBeInTheDocument()
  })

  it('rejects a filled spam trap without describing an email draft', async () => {
    const stop = grantTrustedInteraction()
    const onPrepareDraft = vi.fn(() => true)

    render(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={onPrepareDraft}
      />,
    )

    const user = await fillValidLead()
    // Only an automated client fills the hidden field, so only it sees this message.
    const honeypot = document.getElementById('lead-website') as HTMLInputElement
    await user.type(honeypot, 'https://spam.invalid/')
    await user.click(screen.getByRole('button', { name: 'Send my review request' }))

    expect(submitLeadMock).not.toHaveBeenCalled()
    expect(onPrepareDraft).not.toHaveBeenCalled()
    // The rejection describes the submission, not a mail client that never ran.
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(
      'This submission was not accepted. Use the form controls, then try again.',
    )
    stop()
  })

  it('uses one precise retry alert when protected draft preparation is blocked', async () => {
    let currentTime = 0
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)

    render(
      <LeadIntakeForm
        blockedNotice="Give the page a moment, then use the contact button again."
        formTitle="Share the workflow context"
        onPrepareDraft={() => false}
      />,
    )

    const user = await fillValidLead()
    currentTime = 2_000
    await user.click(
      screen.getByRole('button', { name: 'Send my review request' }),
    )

    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toHaveTextContent(
      'Give the page a moment, then use the contact button again.',
    )
    // The caller's specific notice replaces the generic one rather than joining it.
    expect(screen.queryByText(/was not accepted/i)).not.toBeInTheDocument()
  })

  it('rejects a submit with no trusted interaction without touching the network', async () => {
    let currentTime = 0
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    const onPrepareDraft = vi.fn(() => false)

    render(
      <LeadIntakeForm
        blockedNotice="Give the page a moment, then use the contact button again."
        formTitle="Share the workflow context"
        onPrepareDraft={onPrepareDraft}
      />,
    )

    const user = await fillValidLead()
    currentTime = 2_000
    const form = document.querySelector('form')
    await user.click(screen.getByRole('button', { name: 'Send my review request' }))
    form?.requestSubmit()

    expect(submitLeadMock).not.toHaveBeenCalled()
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent(
      'Give the page a moment, then use the contact button again.',
    )
  })

  it('keeps every field validation message after the submission change', async () => {
    let currentTime = 0
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    const user = userEvent.setup()
    render(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={() => true}
      />,
    )

    await user.type(screen.getByLabelText(/^Work email/), 'not-an-email')
    await user.type(screen.getByLabelText(/^Workflow to review/), 'too short')
    currentTime = 2_000
    await user.click(screen.getByRole('button', { name: 'Send my review request' }))

    expect(screen.getByText('Enter your name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid work email.')).toBeInTheDocument()
    expect(
      screen.getByText('Describe the workflow in at least 20 characters.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Select the current system.')).toBeInTheDocument()
    expect(screen.getByText('Select your timing.')).toBeInTheDocument()
    expect(submitLeadMock).not.toHaveBeenCalled()
  })

  it('confirms a delivered request without opening an email draft', async () => {
    let currentTime = 0
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    const onPrepareDraft = vi.fn(() => true)
    const stop = grantTrustedInteraction()

    render(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={onPrepareDraft}
      />,
    )

    const user = await fillValidLead()
    currentTime = 2_000
    await user.click(screen.getByRole('button', { name: 'Send my review request' }))

    await waitFor(() => expect(submitLeadMock).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Your request is in.'),
    )
    expect(onPrepareDraft).not.toHaveBeenCalled()
    stop()
  })

  it('falls back to the email draft when the endpoint cannot be reached', async () => {
    let currentTime = 0
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    submitLeadMock.mockResolvedValue({ status: 'unreachable' })
    const onPrepareDraft = vi.fn((mailTo: string) => Boolean(mailTo))
    const stop = grantTrustedInteraction()

    render(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={onPrepareDraft}
      />,
    )

    const user = await fillValidLead()
    currentTime = 2_000
    await user.click(screen.getByRole('button', { name: 'Send my review request' }))

    await waitFor(() => expect(onPrepareDraft).toHaveBeenCalledTimes(1))
    expect(String(onPrepareDraft.mock.calls[0][0])).toContain('mailto:')
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'could not be delivered directly',
      ),
    )
    stop()
  })

  it('shows the server reason when the endpoint rejects the submission', async () => {
    let currentTime = 0
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime)
    submitLeadMock.mockResolvedValue({
      message: 'Enter a valid work email.',
      status: 'rejected',
    })
    const onPrepareDraft = vi.fn(() => true)
    const stop = grantTrustedInteraction()

    render(
      <LeadIntakeForm
        formTitle="Share the workflow context"
        onPrepareDraft={onPrepareDraft}
      />,
    )

    const user = await fillValidLead()
    currentTime = 2_000
    await user.click(screen.getByRole('button', { name: 'Send my review request' }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid work email.'),
    )
    expect(onPrepareDraft).not.toHaveBeenCalled()
    stop()
  })
})
