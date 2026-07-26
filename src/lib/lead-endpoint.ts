/**
 * Where lead submissions are posted.
 *
 * This is an Apps Script web app deployment owned by the ahzi.tech Google
 * Workspace account. The URL ships in the client bundle, which is inherent to a
 * static site; the endpoint validates and rate-limits on its own side.
 *
 * `VITE_LEAD_ENDPOINT` overrides it for local checks. Under `vitest` the endpoint
 * resolves to empty so a test run can never post to the live deployment; the
 * submission path is exercised with an injected transport instead.
 */

type LeadEnvironment = {
  MODE?: string
  VITE_LEAD_ENDPOINT?: string
}

const deployedEndpoint =
  'https://script.google.com/macros/s/AKfycbyhraZgjSrqk-dey0FegluNwHaZSFDNasH7_BcwmZJV6GWAFqkJgovMZjQYvZkRaPGW/exec'

const environment = (import.meta.env ?? {}) as unknown as LeadEnvironment

export const leadEndpoint =
  environment.MODE === 'test' ? '' : environment.VITE_LEAD_ENDPOINT || deployedEndpoint
