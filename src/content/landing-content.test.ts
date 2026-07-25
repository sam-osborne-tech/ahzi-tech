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

  it('points focused pages at existing relevant interactive content', () => {
    const scenarioIds = new Set(siteContent.agentLab.scenarios.map(({ id }) => id))
    const offeringIds = new Set(siteContent.offerings.items.map(({ id }) => id))
    const agentIds = new Set(siteContent.agentCatalog.items.map(({ id }) => id))
    const useCaseIds = new Set(siteContent.useCases.items.map(({ id }) => id))

    for (const { agentLabScenarioId, carouselDefaults } of landingPages) {
      expect(scenarioIds).toContain(agentLabScenarioId)
      if (carouselDefaults.offeringId) {
        expect(offeringIds).toContain(carouselDefaults.offeringId)
      }
      if (carouselDefaults.agentId) {
        expect(agentIds).toContain(carouselDefaults.agentId)
      }
      if (carouselDefaults.useCaseId) {
        expect(useCaseIds).toContain(carouselDefaults.useCaseId)
      }
    }
  })

  it('keeps service landing pages aligned with their dedicated walkthroughs', () => {
    expect(landingForPath('/salesforce-service/')?.carouselDefaults.useCaseId).toBe(
      'use-case-service-triage',
    )
    const fieldService = landingForPath('/field-service-operations/')
    expect(fieldService?.agentLabScenarioId).toBe('field-service-dispatch')
    expect(fieldService?.carouselDefaults.agentId).toBe('field-service-dispatch')
    expect(fieldService?.carouselDefaults.useCaseId).toBe('use-case-field-service')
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
    expect(harness?.agentLabScenarioId).toBe('business-harness')
    expect(harness?.carouselDefaults.offeringId).toBe(
      'offering-embedded-copilot',
    )
    expect(harness?.carouselDefaults.agentId).toBe(
      'knowledge-operations-copilot',
    )
    expect(harness?.carouselDefaults.useCaseId).toBe(
      'use-case-embedded-copilot',
    )

    const training = landingForPath('/agentic-engineering-training/')
    expect(training?.agentLabScenarioId).toBe('release-evaluation')
    expect(training?.carouselDefaults.offeringId).toBe(
      'offering-agent-operations',
    )
    expect(training?.carouselDefaults.agentId).toBe(
      'agent-release-watchdog',
    )
    expect(training?.carouselDefaults.useCaseId).toBe(
      'use-case-agent-release',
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
