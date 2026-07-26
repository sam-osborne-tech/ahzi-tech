import { describe, expect, it, vi } from 'vitest'
import { collectLeadAttribution, type LeadIntakeValues } from './lead-intake'
import { buildLeadPayload, submitLead } from './lead-submission'

const endpoint = 'https://script.google.test/macros/s/deployment/exec'

function leadValues(overrides: Partial<LeadIntakeValues> = {}): LeadIntakeValues {
  return {
    company: '  Northwind  Supply ',
    email: ' buyer@northwind.example ',
    name: '  Dana   Reed ',
    system: 'Salesforce or another CRM',
    timing: 'Ready to scope now',
    website: '',
    workflow: 'Renewal quotes wait three days on a manual approval that nobody owns.',
    ...overrides,
  }
}

const attribution = collectLeadAttribution(
  'https://ahzi.tech/?utm_source=linkedin&utm_medium=social',
  'https://www.linkedin.com/feed/',
)

function jsonResponse(body: unknown, ok = true) {
  return { json: async () => body, ok } as Response
}

describe('buildLeadPayload', () => {
  it('sends sanitized fields plus attribution and the spam trap', () => {
    const payload = buildLeadPayload(leadValues(), attribution)

    expect(payload.name).toBe('Dana Reed')
    expect(payload.company).toBe('Northwind Supply')
    expect(payload.email).toBe('buyer@northwind.example')
    expect(payload.landingPage).toBe('/')
    expect(payload.referrer).toBe('https://www.linkedin.com')
    expect(payload.campaign).toEqual({ utm_medium: 'social', utm_source: 'linkedin' })
    expect(payload.website).toBe('')
  })

  it('forwards a filled spam trap so a direct post is still caught server side', () => {
    const payload = buildLeadPayload(leadValues({ website: 'https://spam.example' }), attribution)

    expect(payload.website).toBe('https://spam.example')
  })
})

describe('submitLead', () => {
  it('posts a preflight-free simple request and reports a confirmed send', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: true }))

    const outcome = await submitLead(leadValues(), attribution, {
      endpoint,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(outcome).toEqual({ status: 'sent' })
    expect(fetchImpl).toHaveBeenCalledTimes(1)

    const [calledUrl, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(calledUrl).toBe(endpoint)
    expect(init.method).toBe('POST')
    expect(init.redirect).toBe('follow')
    // text/plain keeps this a CORS-simple request; Apps Script cannot answer a preflight.
    expect(init.headers).toEqual({ 'Content-Type': 'text/plain;charset=UTF-8' })
    expect(JSON.parse(String(init.body)).name).toBe('Dana Reed')
  })

  it('surfaces a server-side rejection with its reason', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: 'Enter a valid work email.', ok: false }),
    )

    const outcome = await submitLead(leadValues(), attribution, {
      endpoint,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(outcome).toEqual({ message: 'Enter a valid work email.', status: 'rejected' })
  })

  it('falls back to a generic reason when the rejection carries none', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: false }))

    const outcome = await submitLead(leadValues(), attribution, {
      endpoint,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(outcome).toEqual({
      message: 'That submission could not be accepted.',
      status: 'rejected',
    })
  })

  it('reports unreachable when the network fails, so the caller can fall back', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })

    const outcome = await submitLead(leadValues(), attribution, {
      endpoint,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(outcome).toEqual({ status: 'unreachable' })
  })

  it('reports unreachable on a non-ok response instead of claiming receipt', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: true }, false))

    const outcome = await submitLead(leadValues(), attribution, {
      endpoint,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(outcome).toEqual({ status: 'unreachable' })
  })

  it('reports unreachable when the body is not readable JSON', async () => {
    const fetchImpl = vi.fn(async () => ({
      json: async () => {
        throw new SyntaxError('Unexpected token')
      },
      ok: true,
    }))

    const outcome = await submitLead(leadValues(), attribution, {
      endpoint,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(outcome).toEqual({ status: 'unreachable' })
  })

  it('never touches the network when no endpoint is configured', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: true }))

    const outcome = await submitLead(leadValues(), attribution, {
      endpoint: '',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(outcome).toEqual({ status: 'unreachable' })
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})
