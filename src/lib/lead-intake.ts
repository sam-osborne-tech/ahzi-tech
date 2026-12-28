import { buildMailTo } from './contact'

const minimumSubmissionTimeMs = 1_500
const maximumEmailLength = 254
const maximumNameLength = 80
const maximumCompanyLength = 120
const minimumWorkflowLength = 20
const maximumWorkflowLength = 1_500
const maximumAttributionLength = 160
const attributionStorageKey = 'ahzi.first-touch-attribution.v1'
const attributionStorageOrigin = 'https://ahzi.tech'

export const systemOptions = [
  'Salesforce',
  'Another CRM or ERP',
  'Spreadsheets, email and documents',
  'Custom software',
  'Several systems',
  'Not sure yet',
] as const

export const timingOptions = [
  'Ready to start',
  'In the next three months',
  'Exploring',
] as const

const campaignKeys = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
] as const

type CampaignKey = (typeof campaignKeys)[number]

export type LeadIntakeValues = {
  company: string
  email: string
  name: string
  system: string
  timing: string
  website: string
  workflow: string
}

export type LeadIntakeField = keyof Omit<LeadIntakeValues, 'website'>

export type LeadAttribution = {
  campaign: Partial<Record<CampaignKey, string>>
  landingPage: string
  referrer?: string
}

export type LeadValidationResult = {
  errors: Partial<Record<LeadIntakeField, string>>
  isSpam: boolean
}

type LeadAttributionStorage = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

function cleanText(value: string, maximumLength: number) {
  const bounded = value.slice(0, maximumLength * 2)
  const safeCharacters = Array.from(bounded).filter((character) => {
    const code = character.charCodeAt(0)
    return code >= 32 || code === 9 || code === 10 || code === 13
  })

  return safeCharacters.join('').trim().slice(0, maximumLength)
}

function cleanSingleLine(value: string, maximumLength: number) {
  return cleanText(value, maximumLength)
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
}

function isValidEmail(value: string) {
  if (!value || value.length > maximumEmailLength || value.includes(' ')) return false

  const parts = value.split('@')
  if (parts.length !== 2) return false

  const [localPart, domain] = parts
  return Boolean(
    localPart &&
      domain &&
      domain.includes('.') &&
      !domain.startsWith('.') &&
      !domain.endsWith('.'),
  )
}

function isOneOf(value: string, options: readonly string[]) {
  return options.includes(value)
}

export function validateLeadIntake(
  values: LeadIntakeValues,
  pageOpenMs: number,
): LeadValidationResult {
  const errors: LeadValidationResult['errors'] = {}
  const name = cleanSingleLine(values.name, maximumNameLength)
  const email = cleanSingleLine(values.email, maximumEmailLength)
  const workflow = cleanText(values.workflow, maximumWorkflowLength)
  const isSpam =
    Boolean(values.website.trim()) || pageOpenMs < minimumSubmissionTimeMs

  if (values.name.length > maximumNameLength) {
    errors.name = 'Keep your name under 80 characters.'
  } else if (name.length < 2) {
    errors.name = 'Enter your name.'
  }
  if (values.email.length > maximumEmailLength) {
    errors.email = 'Keep the email under 254 characters.'
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid work email.'
  }
  if (values.company.length > maximumCompanyLength) {
    errors.company = 'Keep the company name under 120 characters.'
  }
  if (workflow.length < minimumWorkflowLength) {
    errors.workflow = 'Describe what you need in at least 20 characters.'
  }
  if (values.workflow.length > maximumWorkflowLength) {
    errors.workflow = 'Keep the description under 1,500 characters.'
  }
  if (!isOneOf(values.system, systemOptions)) errors.system = 'Select where the work lives today.'
  if (!isOneOf(values.timing, timingOptions)) errors.timing = 'Select when you want to start.'

  return { errors, isSpam }
}

// Puts what a tool on the page found below anything the visitor has written.
export function addLeadDraft(values: LeadIntakeValues, draft: string): LeadIntakeValues {
  const written = values.workflow.trim()
  const workflow = written.includes(draft)
    ? written
    : [written, draft].filter(Boolean).join('\n\n').slice(0, maximumWorkflowLength)
  return { ...values, system: systemOptions[0], workflow }
}

function safeUrl(value: string) {
  try {
    return new URL(value)
  } catch {
    return undefined
  }
}

function safeLandingPath(url: URL | undefined) {
  return url ? cleanSingleLine(url.pathname, maximumAttributionLength) : ''
}

function safeReferrerOrigin(url: URL | undefined) {
  return url ? cleanSingleLine(url.origin, maximumAttributionLength) : ''
}

function firstCampaignValue(url: URL, key: CampaignKey) {
  return url.searchParams
    .getAll(key)
    .map((value) => cleanSingleLine(value, maximumAttributionLength))
    .find(Boolean)
}

export function collectLeadAttribution(locationHref: string, referrer: string): LeadAttribution {
  const campaign: LeadAttribution['campaign'] = {}
  const landingUrl = safeUrl(locationHref)
  const landingPage = safeLandingPath(landingUrl) || 'Unknown'

  if (landingUrl) {
    for (const key of campaignKeys) {
      const value = firstCampaignValue(landingUrl, key)
      if (value) campaign[key] = value
    }
  }

  const referrerUrl = safeUrl(referrer)
  const referrerOrigin = safeReferrerOrigin(referrerUrl)

  return {
    campaign,
    landingPage,
    referrer:
      referrerOrigin && referrerUrl?.origin !== landingUrl?.origin
        ? referrerOrigin
        : undefined,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseStoredAttribution(value: string | null) {
  if (!value) return undefined

  try {
    const stored = JSON.parse(value) as unknown
    if (!isRecord(stored) || !isRecord(stored.campaign)) return undefined
    if (typeof stored.landingPage !== 'string') return undefined

    const landingPath = cleanSingleLine(stored.landingPage, maximumAttributionLength)
    if (!landingPath.startsWith('/') || landingPath.startsWith('//')) return undefined

    const landingUrl = new URL(landingPath, attributionStorageOrigin)
    if (landingUrl.origin !== attributionStorageOrigin) return undefined

    for (const key of campaignKeys) {
      const value = stored.campaign[key]
      if (typeof value === 'string') landingUrl.searchParams.set(key, value)
    }

    const referrer = typeof stored.referrer === 'string' ? stored.referrer : ''
    return collectLeadAttribution(landingUrl.toString(), referrer)
  } catch {
    return undefined
  }
}

export function collectFirstTouchLeadAttribution(
  locationHref: string,
  referrer: string,
  storage?: LeadAttributionStorage,
) {
  const currentAttribution = collectLeadAttribution(locationHref, referrer)
  if (!storage) return currentAttribution

  try {
    const storedAttribution = parseStoredAttribution(
      storage.getItem(attributionStorageKey),
    )
    if (storedAttribution) return storedAttribution

    storage.setItem(attributionStorageKey, JSON.stringify(currentAttribution))
  } catch {
    return currentAttribution
  }

  return currentAttribution
}

function attributionLines(attribution: LeadAttribution) {
  const lines = campaignKeys.flatMap((key) => {
    const value = attribution.campaign[key]
    return value ? [`${key}: ${value}`] : []
  })

  lines.push(`Landing page: ${attribution.landingPage}`)
  lines.push(`Referrer: ${attribution.referrer ?? 'Direct or unavailable'}`)
  return lines
}

export type NormalizedLead = {
  company: string
  email: string
  name: string
  system: string
  timing: string
  workflow: string
}

/**
 * Single source of truth for the sanitized field values. Both the posted payload
 * and the mailto fallback build from this so the two paths can never drift.
 */
export function normalizeLeadValues(values: LeadIntakeValues): NormalizedLead {
  return {
    company: cleanSingleLine(values.company, maximumCompanyLength),
    email: cleanSingleLine(values.email, maximumEmailLength),
    name: cleanSingleLine(values.name, maximumNameLength),
    system: cleanSingleLine(values.system, maximumAttributionLength),
    timing: cleanSingleLine(values.timing, maximumAttributionLength),
    workflow: cleanText(values.workflow, maximumWorkflowLength),
  }
}

export function buildLeadMailTo(
  values: LeadIntakeValues,
  attribution: LeadAttribution,
) {
  const { company, email, name, system, timing, workflow } = normalizeLeadValues(values)
  const subject = company ? `Project request from ${company}` : 'Project request'
  const body = [
    `Name: ${name}`,
    `Work email: ${email}`,
    `Company: ${company || 'Not provided'}`,
    `Where the work lives today: ${system}`,
    `When to start: ${timing}`,
    '',
    'What is needed:',
    workflow,
    '',
    'How this page was reached:',
    ...attributionLines(attribution),
  ].join('\n')
  return buildMailTo(subject, body)
}
