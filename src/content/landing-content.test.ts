import { describe, expect, it } from 'vitest'
import { siteContent } from './site-content'
import { landingForPath, landingPages } from './landing-content'

describe('landing content routing', () => {
  it.each(landingPages)('maps $path to $id', ({ id, path }) => {
    expect(landingForPath(path)?.id).toBe(id)
    expect(landingForPath(path.slice(0, -1))?.id).toBe(id)
    expect(landingForPath(`${path}index.html`)?.id).toBe(id)
  })

  it('does not treat the home page or unknown paths as focused landing pages', () => {
    expect(landingForPath('/')).toBeUndefined()
    expect(landingForPath('/not-a-page/')).toBeUndefined()
  })

  it('keeps every focused page pointed at the same qualification path', () => {
    for (const page of landingPages) {
      expect(page.hero.ctas.map(({ target }) => target)).toEqual([
        '#schedule',
        '#readiness',
      ])
      expect(page.buyerQuestions).toHaveLength(3)
      expect(page.proof).toHaveLength(4)
      expect(page.booking.ctaLabel).toMatch(/^Book the .+ review$/)
      expect(page.booking.title).toMatch(/calendar\.$/)
    }
  })

  it('points focused pages at existing relevant offerings', () => {
    const offeringIds = new Set(siteContent.offerings.items.map(({ id }) => id))

    for (const { offeringId } of landingPages) {
      expect(offeringIds).toContain(offeringId)
    }
  })

  it('keeps service landing pages aligned with their production build offering', () => {
    expect(landingForPath('/salesforce-service/')?.offeringId).toBe(
      'offering-production-agent',
    )
    expect(landingForPath('/field-service-operations/')?.offeringId).toBe(
      'offering-production-agent',
    )
  })

  it('links each productized offering to a focused buyer page', () => {
    const focusedPaths = new Set(landingPages.map(({ path }) => path))

    for (const { cta } of siteContent.offerings.items) {
      expect(focusedPaths).toContain(cta.target)
    }
    expect(
      siteContent.offerings.items.find(
        ({ id }) => id === 'offering-embedded-copilot',
      )?.cta.target,
    ).toBe('/business-ai-harness/')
    expect(
      siteContent.offerings.items.find(
        ({ id }) => id === 'offering-agent-operations',
      )?.cta.target,
    ).toBe('/agentic-engineering-training/')
  })

  it('maps the new core-offering pages to their focused interactive paths', () => {
    const harness = landingForPath('/business-ai-harness/')
    expect(harness?.offeringId).toBe(
      'offering-embedded-copilot',
    )

    const training = landingForPath('/agentic-engineering-training/')
    expect(training?.offeringId).toBe(
      'offering-agent-operations',
    )
  })

  it('keeps focused buyer copy concrete and free of unsupported claims', () => {
    const copy = landingPages
      .flatMap((page) => [
        page.hero.badge,
        page.hero.body,
        page.hero.title,
        page.hero.reviewTitle,
        ...page.hero.reviewOutputs,
        page.sectionBody,
        page.sectionTitle,
        page.outcome,
        ...page.buyerQuestions,
        ...page.proof,
      ])
      .join('\n')

    expect(copy).not.toMatch(/[–—]/)
    expect(copy).not.toMatch(
      /\b(?:guaranteed|industry-leading|best-in-class|cost savings|roi|accuracy rate)\b/i,
    )
  })
})
