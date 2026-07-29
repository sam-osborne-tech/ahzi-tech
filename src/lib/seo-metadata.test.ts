/// <reference types="node" />

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { landingPages } from '../content/landing-content'

const scriptStart = '<script type="application/ld+json">'
const scriptEnd = '</script>'
const siteOrigin = 'https://ahzi.tech'
const expectedTitles = [
  ['index.html', 'AI Agent Development Services | Ahzi'],
  ['workflow-rescue/index.html', 'Spreadsheet Workflow Automation | Ahzi'],
  ['salesforce-service/index.html', 'Salesforce AI Agent Implementation | Ahzi'],
  ['field-service-operations/index.html', 'Field Service Workflow Automation | Ahzi'],
  ['contract-intelligence/index.html', 'Contract Intelligence Systems | Ahzi'],
  ['revenue-operations/index.html', 'Revenue Operations Automation | Ahzi'],
  ['business-ai-harness/index.html', 'Business AI Harness and Custom Models | Ahzi'],
  ['agentic-engineering-training/index.html', 'Agentic Engineering Training for Teams | Ahzi'],
  ['agent-evaluation/index.html', 'AI Agent Evaluation and Operations | Ahzi'],
] as const
const routeSocialImages = new Map<string, string>([
  [
    'business-ai-harness/index.html',
    'ahzi-business-ai-harness-social.png',
  ],
])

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
  it('keeps the focused route inventory aligned with the sitemap and source pages', () => {
    const sitemap = htmlFor('public/sitemap.xml')
    const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
      ([, url]) => url,
    )
    const focusedUrls = landingPages.map(({ path }) => `${siteOrigin}${path}`)
    const sourcePages = [
      htmlFor('index.html'),
      ...landingPages.map(({ path }) => htmlFor(`${path.slice(1)}index.html`)),
    ]
    const titles = sourcePages.map((html) => html.match(/<title>(.*?)<\/title>/)?.[1])
    const descriptions = sourcePages.map(
      (html) =>
        html.match(/<meta\s+name="description"\s+content="([^"]+)"/s)?.[1],
    )

    expect(sitemapUrls).toEqual([`${siteOrigin}/`, ...focusedUrls])
    expect(new Set(titles).size).toBe(sourcePages.length)
    expect(new Set(descriptions).size).toBe(sourcePages.length)
    expect(titles).not.toContain(undefined)
    expect(descriptions).not.toContain(undefined)
    for (const [file, title] of expectedTitles) {
      const html = htmlFor(file)
      const socialImage = routeSocialImages.get(file) ?? 'ahzi-social-v2.png'
      const openGraphImage = html.match(
        /<meta\s+property="og:image"\s+content="([^"]+)"/s,
      )?.[1]
      const twitterImage = html.match(
        /<meta\s+name="twitter:image"\s+content="([^"]+)"/s,
      )?.[1]

      expect(html).toContain(`<title>${title}</title>`)
      expect(html).toContain(`<meta property="og:title" content="${title}"`)
      expect(html).toContain(`<meta name="twitter:title" content="${title}"`)
      expect(openGraphImage).toBe(`${siteOrigin}/${socialImage}`)
      expect(twitterImage).toBe(`${siteOrigin}/${socialImage}`)
      expect(() => htmlFor(`public/${socialImage}`)).not.toThrow()
    }
    for (const html of sourcePages) {
      const openGraphImageAlt = html.match(
        /<meta\s+property="og:image:alt"\s+content="([^"]+)"/s,
      )?.[1]
      const twitterImageAlt = html.match(
        /<meta\s+name="twitter:image:alt"\s+content="([^"]+)"/s,
      )?.[1]

      expect(html).toContain('<meta name="theme-color" content="#050505"')
      expect(openGraphImageAlt).toBeTruthy()
      expect(twitterImageAlt).toBe(openGraphImageAlt)
    }
    for (const { path } of landingPages) {
      const html = htmlFor(`${path.slice(1)}index.html`)

      expect(html).toContain(`<link rel="canonical" href="${siteOrigin}${path}"`)
    }
  })

  it('publishes one canonical organization, website, and workflow rescue service', () => {
    const data = structuredDataFrom('index.html')
    const service = data['@graph'].find((entry: { '@type': string }) => entry['@type'] === 'Service')
    const organization = data['@graph'].find(
      (entry: { '@type': string }) => entry['@type'] === 'Organization',
    )
    const website = data['@graph'].find(
      (entry: { '@type': string }) => entry['@type'] === 'WebSite',
    )

    expect(service).toMatchObject({
      '@id': 'https://ahzi.tech/workflow-rescue/#service',
      name: 'Workflow Rescue Review',
      provider: { '@id': 'https://ahzi.tech/#organization' },
      potentialAction: {
        '@type': 'ScheduleAction',
        target: 'https://calendar.app.google/iZFNmHDbrXwZFbQv5',
      },
      url: 'https://ahzi.tech/workflow-rescue/',
    })
    expect(website).toEqual({
      '@id': 'https://ahzi.tech/#website',
      '@type': 'WebSite',
      name: 'Ahzi',
      publisher: { '@id': 'https://ahzi.tech/#organization' },
      url: 'https://ahzi.tech/',
    })
    expect(organization).not.toHaveProperty('telephone')
    expect(organization.knowsAbout).toEqual(
      expect.arrayContaining([
        'AI transformation implementation',
        'Salesforce AI implementation',
        'Custom AI harnesses',
        'Business-specific AI model systems',
        'Agentic engineering training',
      ]),
    )
  })

  it('aligns the business AI harness metadata with its visible positioning', () => {
    const html = htmlFor('business-ai-harness/index.html')

    expect(html).toContain('Build a business-specific AI system')
    expect(html).not.toMatch(/personalized business (?:brain|AI harness)/i)
  })

  it.each([
    ['workflow-rescue/index.html', 'https://ahzi.tech/workflow-rescue/'],
    ['salesforce-service/index.html', 'https://ahzi.tech/salesforce-service/'],
    ['field-service-operations/index.html', 'https://ahzi.tech/field-service-operations/'],
    ['contract-intelligence/index.html', 'https://ahzi.tech/contract-intelligence/'],
    ['revenue-operations/index.html', 'https://ahzi.tech/revenue-operations/'],
    ['business-ai-harness/index.html', 'https://ahzi.tech/business-ai-harness/'],
    ['agentic-engineering-training/index.html', 'https://ahzi.tech/agentic-engineering-training/'],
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
    expect(service.potentialAction).toEqual({
      '@type': 'ScheduleAction',
      target: 'https://calendar.app.google/iZFNmHDbrXwZFbQv5',
    })
  })
})
