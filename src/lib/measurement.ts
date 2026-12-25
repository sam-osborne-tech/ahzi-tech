type VisitCounter = {
  track: (event: string) => void
}

export const bookingOpenedEvent = 'Booking page opened'
export const formSentEvent = 'Form sent'

// Umami counts visits without cookies. Its script is on the page only when the
// build is given the site's id, which vite.config.ts reads too.
export const countsVisits = Boolean(import.meta.env.VITE_UMAMI_WEBSITE_ID)

export function recordEvent(event: string) {
  const { umami } = window as Window & { umami?: VisitCounter }
  umami?.track(event)
}
