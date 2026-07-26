import { leadEndpoint } from './lead-endpoint'
import {
  normalizeLeadValues,
  type LeadAttribution,
  type LeadIntakeValues,
} from './lead-intake'

const requestTimeoutMs = 15_000
const genericRejection = 'That submission could not be accepted.'

/**
 * Apps Script cannot answer a CORS preflight, so the request is kept
 * "simple" with a text/plain content type and the endpoint parses the JSON body
 * itself. Verified against the live deployment: the POST to /exec answers 302 with
 * `access-control-allow-origin: *`, and the redirect target answers 200
 * `application/json` with the same header, so the browser can read the result.
 */
const simpleContentType = 'text/plain;charset=UTF-8'

export type LeadSubmissionOutcome =
  | { status: 'sent' }
  | { status: 'rejected'; message: string }
  | { status: 'unreachable' }

export type LeadPayload = {
  campaign: LeadAttribution['campaign']
  company: string
  email: string
  landingPage: string
  name: string
  referrer: string
  system: string
  timing: string
  website: string
  workflow: string
}

type SubmitLeadOptions = {
  endpoint?: string
  fetchImpl?: typeof fetch
}

export function buildLeadPayload(
  values: LeadIntakeValues,
  attribution: LeadAttribution,
): LeadPayload {
  const normalized = normalizeLeadValues(values)

  return {
    ...normalized,
    campaign: attribution.campaign,
    landingPage: attribution.landingPage,
    referrer: attribution.referrer ?? '',
    // Forwarded so a direct POST that skips the browser is still caught server side.
    website: values.website,
  }
}

function outcomeFromBody(body: unknown): LeadSubmissionOutcome {
  if (typeof body !== 'object' || body === null) return { status: 'unreachable' }

  const result = body as { error?: unknown; ok?: unknown }
  if (result.ok === true) return { status: 'sent' }

  return {
    status: 'rejected',
    message: typeof result.error === 'string' && result.error ? result.error : genericRejection,
  }
}

/**
 * Posts the lead and reports what actually happened. `unreachable` means the
 * caller must fall back to the mailto draft, because receipt was never confirmed.
 */
export async function submitLead(
  values: LeadIntakeValues,
  attribution: LeadAttribution,
  options: SubmitLeadOptions = {},
): Promise<LeadSubmissionOutcome> {
  const endpoint = options.endpoint ?? leadEndpoint
  const fetchImpl = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined)
  if (!endpoint || !fetchImpl) return { status: 'unreachable' }

  const controller = typeof AbortController === 'function' ? new AbortController() : undefined
  const timeout = controller
    ? setTimeout(() => controller.abort(), requestTimeoutMs)
    : undefined

  try {
    const response = await fetchImpl(endpoint, {
      body: JSON.stringify(buildLeadPayload(values, attribution)),
      headers: { 'Content-Type': simpleContentType },
      method: 'POST',
      redirect: 'follow',
      signal: controller?.signal,
    })

    if (!response.ok) return { status: 'unreachable' }
    return outcomeFromBody(await response.json())
  } catch {
    return { status: 'unreachable' }
  } finally {
    if (timeout !== undefined) clearTimeout(timeout)
  }
}
