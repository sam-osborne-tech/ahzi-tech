/// <reference types="node" />

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const scriptStart = '<script type="application/ld+json">'
const scriptEnd = '</script>'

function htmlFor(relativePath: string) {
  return readFileSync(new URL(`../../${relativePath}`, import.meta.url), 'utf8')
}

function structuredDataFrom(relativePath: string) {
  const html = htmlFor(relativePath)
  const start = html.indexOf(scriptStart)
  const end = html.indexOf(scriptEnd, start)

  if (start < 0 || end < 0) throw new Error('Structured data script is missing')

  return JSON.parse(html.slice(start + scriptStart.length, end))
}

describe('SEO metadata', () => {
  it('publishes valid structured data for the workflow selection offering', () => {
    const data = structuredDataFrom('index.html')
    const service = data['@graph'].find((entry: { '@type': string }) => entry['@type'] === 'Service')

    expect(service).toMatchObject({
      '@id': 'https://ahzi.tech/#workflow-selection-review',
      name: 'Workflow Selection Review',
      provider: { '@id': 'https://ahzi.tech/#organization' },
      potentialAction: {
        '@type': 'ScheduleAction',
        target: 'https://calendar.app.google/iZFNmHDbrXwZFbQv5',
      },
      url: 'https://ahzi.tech/#schedule',
    })
  })

  it.each([
    ['workflow-rescue/index.html', 'https://ahzi.tech/workflow-rescue/'],
    ['salesforce-service/index.html', 'https://ahzi.tech/salesforce-service/'],
    ['field-service-operations/index.html', 'https://ahzi.tech/field-service-operations/'],
    ['contract-intelligence/index.html', 'https://ahzi.tech/contract-intelligence/'],
    ['revenue-operations/index.html', 'https://ahzi.tech/revenue-operations/'],
    ['agent-evaluation/index.html', 'https://ahzi.tech/agent-evaluation/'],
  ])('publishes a canonical, social URL, and service for %s', (file, canonical) => {
    const html = htmlFor(file)
    const data = structuredDataFrom(file)
    const service = data['@graph'].find(
      (entry: { '@type': string }) => entry['@type'] === 'Service',
    )

    expect(html).toContain(`<link rel="canonical" href="${canonical}"`)
    expect(html).toContain(`<meta property="og:url" content="${canonical}"`)
    expect(service.url).toBe(canonical)
    expect(service.provider).toEqual({ '@id': 'https://ahzi.tech/#organization' })
  })
})
