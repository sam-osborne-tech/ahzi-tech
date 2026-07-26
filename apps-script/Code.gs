/**
 * Lead intake endpoint for ahzi.tech.
 *
 * Deployed as a web app under the ahzi.tech Google Workspace account. The static
 * site POSTs the lead form here; this appends a row to the lead spreadsheet and
 * emails a notification. The site keeps a mailto: fallback for when this endpoint
 * is unreachable, so a lead is never lost.
 *
 * Transport note: the client posts text/plain on purpose. Apps Script cannot
 * answer a CORS preflight, so text/plain keeps the request "simple" (no preflight)
 * and the JSON body is parsed here instead of relying on a JSON content type.
 */

var SHEET_TAB_NAME = 'Leads'
var SPREADSHEET_TITLE = 'Ahzi lead intake'
var SPREADSHEET_PROPERTY_KEY = 'leadSpreadsheetId'
var NOTIFICATION_RECIPIENT = 'admin@ahzi.tech'
var LOCK_WAIT_MS = 20000

var FIELD_LIMITS = {
  company: 120,
  email: 254,
  name: 80,
  system: 160,
  timing: 160,
  workflow: 1500,
}

var ATTRIBUTION_LIMIT = 160
var MINIMUM_WORKFLOW_LENGTH = 20
var MINIMUM_NAME_LENGTH = 2

var SHEET_HEADERS = [
  'Received at',
  'Name',
  'Work email',
  'Company',
  'Current system',
  'Timing',
  'Workflow',
  'Landing page',
  'Referrer',
  'utm_source',
  'utm_medium',
  'utm_campaign',
]

function clean(value, maximumLength) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, maximumLength)
}

function cleanSingleLine(value, maximumLength) {
  return clean(value, maximumLength).replace(/\s+/g, ' ')
}

function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@.][^\s@]*\.[^\s@.]+$/.test(value)
}

/** Server-side mirror of the client validation, so a direct POST cannot bypass it. */
function validate(lead) {
  if (clean(lead.website, 200)) return 'That submission could not be accepted.'
  if (lead.name.length < MINIMUM_NAME_LENGTH) return 'Enter your name.'
  if (!looksLikeEmail(lead.email)) return 'Enter a valid work email.'
  if (lead.workflow.length < MINIMUM_WORKFLOW_LENGTH) {
    return 'Describe the workflow in at least 20 characters.'
  }
  if (!lead.system) return 'Select the current system.'
  if (!lead.timing) return 'Select your timing.'
  return ''
}

function normalize(payload) {
  var campaign = payload.campaign && typeof payload.campaign === 'object' ? payload.campaign : {}
  return {
    company: cleanSingleLine(payload.company, FIELD_LIMITS.company),
    email: cleanSingleLine(payload.email, FIELD_LIMITS.email),
    landingPage: cleanSingleLine(payload.landingPage, ATTRIBUTION_LIMIT),
    name: cleanSingleLine(payload.name, FIELD_LIMITS.name),
    referrer: cleanSingleLine(payload.referrer, ATTRIBUTION_LIMIT),
    system: cleanSingleLine(payload.system, FIELD_LIMITS.system),
    timing: cleanSingleLine(payload.timing, FIELD_LIMITS.timing),
    utmCampaign: cleanSingleLine(campaign.utm_campaign, ATTRIBUTION_LIMIT),
    utmMedium: cleanSingleLine(campaign.utm_medium, ATTRIBUTION_LIMIT),
    utmSource: cleanSingleLine(campaign.utm_source, ATTRIBUTION_LIMIT),
    website: payload.website,
    workflow: clean(payload.workflow, FIELD_LIMITS.workflow),
  }
}

/** Returns the lead sheet, creating the spreadsheet on first use. */
function leadSheet() {
  var properties = PropertiesService.getScriptProperties()
  var spreadsheetId = properties.getProperty(SPREADSHEET_PROPERTY_KEY)
  var spreadsheet = null

  if (spreadsheetId) {
    spreadsheet = SpreadsheetApp.openById(spreadsheetId)
  } else {
    spreadsheet = SpreadsheetApp.create(SPREADSHEET_TITLE)
    properties.setProperty(SPREADSHEET_PROPERTY_KEY, spreadsheet.getId())
  }

  var sheet = spreadsheet.getSheetByName(SHEET_TAB_NAME)
  if (!sheet) {
    sheet = spreadsheet.getSheets()[0]
    sheet.setName(SHEET_TAB_NAME)
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEET_HEADERS)
    sheet.setFrozenRows(1)
  }
  return sheet
}

function appendLead(lead) {
  var sheet = leadSheet()
  sheet.appendRow([
    new Date(),
    lead.name,
    lead.email,
    lead.company,
    lead.system,
    lead.timing,
    lead.workflow,
    lead.landingPage,
    lead.referrer,
    lead.utmSource,
    lead.utmMedium,
    lead.utmCampaign,
  ])
  return sheet.getParent().getId()
}

function notify(lead, spreadsheetId) {
  var subject = lead.company
    ? 'Ahzi lead: ' + lead.company + ' (' + lead.timing + ')'
    : 'Ahzi lead: ' + lead.name + ' (' + lead.timing + ')'
  var body = [
    'Name: ' + lead.name,
    'Work email: ' + lead.email,
    'Company: ' + (lead.company || 'Not provided'),
    'Current system: ' + lead.system,
    'Timing: ' + lead.timing,
    '',
    'Workflow to review:',
    lead.workflow,
    '',
    'Source attribution:',
    'Landing page: ' + (lead.landingPage || 'Unknown'),
    'Referrer: ' + (lead.referrer || 'Direct or unavailable'),
    'utm_source: ' + (lead.utmSource || 'None'),
    'utm_medium: ' + (lead.utmMedium || 'None'),
    'utm_campaign: ' + (lead.utmCampaign || 'None'),
    '',
    'Sheet: https://docs.google.com/spreadsheets/d/' + spreadsheetId + '/edit',
  ].join('\n')

  MailApp.sendEmail({ body: body, name: 'Ahzi lead intake', subject: subject, to: NOTIFICATION_RECIPIENT })
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON)
}

function doPost(request) {
  var lock = LockService.getScriptLock()
  try {
    var raw = request && request.postData ? request.postData.contents : ''
    var payload = JSON.parse(raw || '{}')
    var lead = normalize(payload)
    var problem = validate(lead)
    if (problem) return jsonResponse({ error: problem, ok: false })

    lock.waitLock(LOCK_WAIT_MS)
    var spreadsheetId = appendLead(lead)
    notify(lead, spreadsheetId)
    return jsonResponse({ ok: true })
  } catch (error) {
    return jsonResponse({ error: String(error && error.message ? error.message : error), ok: false })
  } finally {
    try {
      lock.releaseLock()
    } catch (releaseError) {
      // Nothing to release when the lock was never acquired.
    }
  }
}

/** Lets a browser hit the deployment to confirm it is live without submitting a lead. */
function doGet() {
  return jsonResponse({ ok: true, service: 'ahzi-lead-intake' })
}
