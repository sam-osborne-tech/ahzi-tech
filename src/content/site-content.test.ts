import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from '../App'
import {
  flowStageKinds,
  siteContent,
  type OfferingContent,
  type UseCaseContent,
} from './site-content'

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()

function pageHeadings() {
  return [
    siteContent.hero.title,
    ...(siteContent.hero.alternateTitles ?? []),
    siteContent.build.heading.title,
    ...siteContent.build.phases.map(({ title }) => title),
    siteContent.offerings.heading.title,
    siteContent.platforms.heading,
    ...siteContent.offerings.items.map(({ title }) => title),
    siteContent.useCases.heading.title,
    ...siteContent.useCases.items.map(({ title }) => title),
    siteContent.proof.heading.title,
    ...siteContent.proof.claims.map(({ title }) => title),
    siteContent.booking.heading.title,
    ...siteContent.booking.details.map(({ title }) => title),
    siteContent.conversion.heading.title,
  ]
}

function offeringCopy(offering: OfferingContent) {
  return [
    offering.cta.label,
    offering.summary,
    offering.forWho,
    offering.problem,
    offering.work,
    offering.systems,
    ...offering.deliverables,
    offering.controls,
    offering.nextDecision,
  ]
}

function useCaseCopy(useCase: UseCaseContent) {
  return [
    useCase.summary,
    useCase.startingState,
    useCase.systemMap,
    useCase.agentBehavior,
    useCase.humanControls,
    useCase.exceptionPath,
    useCase.decisionEvidence,
    ...useCase.flow,
  ]
}

function bodyCopy() {
  return [
    siteContent.hero.body,
    ...siteContent.hero.reviewOutputs,
    siteContent.build.heading.body,
    ...siteContent.build.phases.flatMap(({ ahzi, client, output }) => [
      ahzi,
      client,
      output,
    ]),
    ...Object.values(siteContent.build.roleLabels),
    siteContent.useCases.stagesNote,
    ...siteContent.flowStages.flatMap(({ detail, label, proof }) => [
      label,
      detail,
      proof,
    ]),
    siteContent.offerings.heading.body,
    siteContent.platforms.body,
    siteContent.platforms.disclaimer,
    ...siteContent.platforms.items.map(({ focus }) => focus),
    ...siteContent.offerings.items.flatMap(offeringCopy),
    siteContent.useCases.heading.body,
    ...siteContent.useCases.items.flatMap(useCaseCopy),
    siteContent.proof.heading.body,
    ...siteContent.proof.claims.flatMap(({ body, context }) => [context, body]),
    ...siteContent.proof.controls,
    siteContent.booking.heading.body,
    ...siteContent.booking.details.flatMap(({ body, title }) => [title, body]),
    ...siteContent.booking.logistics,
    siteContent.conversion.heading.body,
  ].filter(Boolean)
}

function sentences() {
  return bodyCopy().flatMap((copy) =>
    copy
      .split(/(?<=[.!?])\s+/)
      .map(normalize)
      .filter(Boolean),
  )
}

function tokenSet(value: string) {
  return new Set(
    normalize(value)
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter((token) => token.length > 3),
  )
}

function similarity(first: string, second: string) {
  const firstTokens = tokenSet(first)
  const secondTokens = tokenSet(second)
  const intersection = [...firstTokens].filter((token) => secondTokens.has(token)).length
  const union = new Set([...firstTokens, ...secondTokens]).size
  return union ? intersection / union : 0
}

function assertCompleteOffering(offering: OfferingContent) {
  expect(offering.id).toBeTruthy()
  expect(offering.label).toBeTruthy()
  expect(offering.title).toBeTruthy()
  expect(offering.cta.label).toBeTruthy()
  expect(offering.cta.target).toMatch(/^\/[a-z0-9-]+\/$/)
  expect(offering.summary).toBeTruthy()
  expect(offering.forWho).toBeTruthy()
  expect(offering.problem).toBeTruthy()
  expect(offering.work).toBeTruthy()
  expect(offering.systems).toBeTruthy()
  expect(offering.deliverables.length).toBeGreaterThanOrEqual(3)
  expect(offering.controls).toBeTruthy()
  expect(offering.nextDecision).toBeTruthy()
}

function assertCompleteUseCase(useCase: UseCaseContent) {
  expect(useCase.id).toBeTruthy()
  expect(useCase.label).toBeTruthy()
  expect(useCase.title).toBeTruthy()
  expect(useCase.summary).toBeTruthy()
  expect(useCase.startingState).toBeTruthy()
  expect(useCase.systemMap).toBeTruthy()
  expect(useCase.agentBehavior).toBeTruthy()
  expect(useCase.humanControls).toBeTruthy()
  expect(useCase.exceptionPath).toBeTruthy()
  expect(useCase.decisionEvidence).toBeTruthy()
  expect(useCase.flow.length).toBeGreaterThanOrEqual(4)
}

describe('site content', () => {
  it('uses one distinct heading for every narrative job', () => {
    const headings = pageHeadings().map(normalize)
    expect(new Set(headings).size).toBe(headings.length)
  })

  it('does not repeat or closely paraphrase long body copy', () => {
    const pageSentences = sentences()
    const longBlocks = bodyCopy().filter((copy) => copy.length >= 80)

    expect(new Set(pageSentences).size).toBe(pageSentences.length)
    for (let first = 0; first < longBlocks.length; first += 1) {
      for (let second = first + 1; second < longBlocks.length; second += 1) {
        expect(
          similarity(longBlocks[first], longBlocks[second]),
          `Copy is too similar:\n${longBlocks[first]}\n${longBlocks[second]}`,
        ).toBeLessThan(0.72)
      }
    }
  })

  it('defines complete productized offerings with tangible decisions', () => {
    expect(siteContent.offerings.items.length).toBeGreaterThanOrEqual(4)
    expect(siteContent.offerings.items.length).toBeLessThanOrEqual(5)
    siteContent.offerings.items.forEach(assertCompleteOffering)
  })

  it('keeps every requested core capability explicit in the offering system', () => {
    const copy = [
      siteContent.offerings.heading.title,
      siteContent.offerings.heading.body,
      ...siteContent.offerings.items.flatMap((offering) => [
        offering.title,
        offering.summary,
        offering.work,
        ...offering.deliverables,
      ]),
      ...siteContent.proof.claims.map(({ body }) => body),
    ].join('\n')

    expect(copy).toMatch(/senior AI engineering/i)
    expect(copy).toMatch(/AI transformation/i)
    expect(copy).toMatch(/Salesforce/i)
    expect(copy).toMatch(/two decades of Salesforce/i)
    expect(copy).toMatch(/cross-stack/i)
    expect(copy).toMatch(/custom (?:development|software)/i)
    expect(copy).toMatch(/custom harness/i)
    expect(copy).toMatch(/agentic engineering/i)
    expect(copy).toMatch(/business ontology/i)
    expect(copy).toMatch(/controlled memory/i)
    expect(copy).toMatch(/model weights/i)
  })

  it('restores the full historical platform set in its original order', () => {
    expect(siteContent.platforms.items.map(({ name }) => name)).toEqual([
      'OpenAI',
      'Anthropic',
      'Salesforce Agentforce',
      'Google Gemini',
      'Microsoft Copilot',
      'AWS Bedrock',
      'Meta Llama',
      'Mistral AI',
      'Cohere',
      'Perplexity',
    ])

    const markup = renderToStaticMarkup(createElement(App))
    expect(markup.match(/data-platform-chip=/g)).toHaveLength(10)
    siteContent.platforms.items.forEach(({ name }) =>
      expect(markup).toContain(`data-platform-chip="${name}"`),
    )
    expect(markup).toContain('data-platform-rail="true"')
    expect(markup.match(/class="platform-cluster/g)).toHaveLength(1)
    expect(markup).toMatch(
      new RegExp(`<h2[^>]*>${siteContent.platforms.heading}</h2>`),
    )
    expect(siteContent.platforms.items.map(({ accent }) => accent)).toEqual([
      '#74aa9c',
      '#d4b896',
      '#00a1e0',
      '#8e75b2',
      '#f25022',
      '#ff9900',
      '#0668e1',
      '#fa520f',
      '#39594d',
      '#20b8a7',
    ])
    expect(markup).toContain(siteContent.platforms.disclaimer)
  })

  it('defines one canonical hero headline plus five alternatives', () => {
    expect(siteContent.hero.alternateTitles).toHaveLength(5)
    expect(
      new Set([siteContent.hero.title, ...siteContent.hero.alternateTitles]).size,
    ).toBe(6)
  })

  it('describes one canonical run as five stages that each leave evidence', () => {
    const stages = siteContent.flowStages

    expect(stages).toHaveLength(flowStageKinds.length)
    for (const stage of stages) {
      expect(stage.label).toBeTruthy()
      expect(stage.detail).toBeTruthy()
      expect(stage.proof).toBeTruthy()
    }
    expect(new Set(stages.map(({ label }) => label)).size).toBe(stages.length)
    expect(new Set(stages.map(({ proof }) => proof)).size).toBe(stages.length)
  })

  it('gives every workflow the same stage count as the canonical run', () => {
    for (const useCase of siteContent.useCases.items) {
      expect(useCase.flow).toHaveLength(flowStageKinds.length)
    }
  })

  it('states the build as ordered steps that name who does what', () => {
    const { phases, roleLabels } = siteContent.build

    expect(phases.length).toBeGreaterThanOrEqual(3)
    expect(new Set(phases.map(({ id }) => id)).size).toBe(phases.length)
    for (const phase of phases) {
      expect(phase.id).toMatch(/^build-[a-z]+$/)
      expect(phase.title).toBeTruthy()
      // Each step says what Ahzi builds, what the client owes, and what lands.
      expect(phase.ahzi).toBeTruthy()
      expect(phase.client).toBeTruthy()
      expect(phase.output).toBeTruthy()
    }
    expect(Object.keys(roleLabels).sort()).toEqual(['ahzi', 'client', 'output'])

    // The section is about the engagement, not about run mechanics, so the
    // canonical stage vocabulary must not leak back into it.
    const buildCopy = [
      siteContent.build.heading.title,
      siteContent.build.heading.body,
      ...phases.flatMap(({ ahzi, client, output, title }) => [
        title,
        ahzi,
        client,
        output,
      ]),
    ].join('\n')
    for (const { label } of siteContent.flowStages) {
      expect(buildCopy).not.toContain(label)
    }
  })

  it('deepens six use cases with controls and exception paths', () => {
    expect(siteContent.useCases.items).toHaveLength(6)
    siteContent.useCases.items.forEach(assertCompleteUseCase)
  })

  it('keeps one carousel for offerings and shows every workflow at once', () => {
    const markup = renderToStaticMarkup(createElement(App))
    const carouselIds = siteContent.offerings.items.map(({ id }) => id)

    expect(new Set(carouselIds).size).toBe(carouselIds.length)
    expect(markup.match(/aria-roledescription="carousel"/g)).toHaveLength(1)
    carouselIds.forEach((id) => {
      expect(markup).toContain(`id="${id}"`)
      expect(markup).toContain(`id="${id}-slide"`)
      expect(markup).toContain(`id="${id}-picker"`)
      expect(markup).toContain(`aria-controls="${id}"`)
    })

    // Workflows are read side by side rather than selected one at a time, and
    // their depth is served in the HTML behind a disclosure instead of a picker.
    for (const useCase of siteContent.useCases.items) {
      expect(markup).toContain(`id="${useCase.id}"`)
      expect(markup).toContain(useCase.decisionEvidence)
    }
    expect(markup).not.toContain('aria-pressed')
    expect(markup.match(/class="disclosure /g)).toHaveLength(
      siteContent.useCases.items.length,
    )

    // One diagram on the page. The shared stage shape is drawn once; each
    // workflow lists its own steps as text instead of repeating the drawing.
    expect(markup.match(/class="flow-diagram[ "]/g)).toHaveLength(1)
    expect(markup.match(/class="workflow-steps"/g)).toHaveLength(
      siteContent.useCases.items.length,
    )
  })

  it('limits quantitative proof to the verified agreement population', () => {
    const quantitativeClaims = siteContent.proof.claims
      .flatMap(({ body, title }) => [title, body])
      .filter((copy) => /\d/.test(copy))
    expect(quantitativeClaims).toEqual([
      expect.stringMatching(/more than 5,000 agreements/i),
    ])
  })

  it('excludes unsupported claims and disallowed punctuation', () => {
    const copy = [...pageHeadings(), ...bodyCopy()].join('\n')

    expect(copy).not.toMatch(/[–—]/)
    expect(copy).not.toMatch(
      /\b(?:certified partner|guaranteed|industry-leading|best-in-class|world-class|cost savings|roi|accuracy rate)\b/i,
    )
    expect(copy).not.toMatch(/\$\s?\d|\d+\s?%/)
  })

  it('removes hedging and defensive AI meta-copy from public content', () => {
    const copy = [...pageHeadings(), ...bodyCopy()].join('\n')

    expect(copy).not.toMatch(
      /\b(?:synthetic walkthrough|no model|not a live model|illustrative|example only|could|may|designed to|can help)\b/i,
    )
    expect(copy).not.toMatch(/\b(?:not claims? of|production execution|what the ui is not)\b/i)
  })

  it('renders the new information architecture in the intended order', () => {
    const markup = renderToStaticMarkup(createElement(App))
    const renderedInventory = [
      siteContent.hero.title,
      siteContent.build.heading.title,
      siteContent.useCases.heading.title,
      siteContent.offerings.heading.title,
      siteContent.platforms.heading,
      siteContent.proof.heading.title,
      siteContent.booking.heading.title,
      siteContent.conversion.heading.title,
      ...siteContent.build.phases.map(({ title }) => title),
      ...siteContent.flowStages.map(({ label }) => label),
      ...siteContent.offerings.items.map(({ title }) => title),
      ...siteContent.useCases.items.map(({ title }) => title),
    ]
    const sectionIndexes = siteContent.narrativeOrder.map((id) => markup.indexOf(`id="${id}"`))

    renderedInventory.forEach((value) => expect(markup).toContain(value))
    expect(sectionIndexes.every((index) => index >= 0)).toBe(true)
    expect(sectionIndexes).toEqual([...sectionIndexes].sort((first, second) => first - second))
  })

  it('resolves every navigation and call-to-action target in the rendered page', () => {
    const markup = renderToStaticMarkup(createElement(App))
    const targets = [
      ...siteContent.nav.map(({ target }) => target),
      ...siteContent.callsToAction.map(({ target }) => target),
    ]

    for (const target of targets) {
      expect(target).toMatch(/^#[a-z0-9-]+$/)
      expect(markup).toContain(`id="${target.slice(1)}"`)
      expect(markup).toContain(`href="${target}"`)
    }

    expect(markup).toContain(`href="${siteContent.booking.bookingUrl}"`)
  })
})
