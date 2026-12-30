import type { LandingPage } from '../content/landing-content'

// A guide answers one question with dates, steps and files. The other focused pages sell
// a service.
export function isGuide({ points }: LandingPage) {
  return points.some(({ code, rows }) => code || rows)
}
