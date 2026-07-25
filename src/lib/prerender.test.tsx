import { describe, expect, it } from 'vitest'
import { landingPages } from '../content/landing-content'
import { siteContent } from '../content/site-content'
import { prerenderRoutes, render } from '../entry-server'

const canonicalRoutes = [
  { outputPath: 'index.html', pathname: '/' },
  {
    outputPath: 'workflow-rescue/index.html',
    pathname: '/workflow-rescue/',
  },
  {
    outputPath: 'salesforce-service/index.html',
    pathname: '/salesforce-service/',
  },
  {
    outputPath: 'field-service-operations/index.html',
    pathname: '/field-service-operations/',
  },
  {
    outputPath: 'contract-intelligence/index.html',
    pathname: '/contract-intelligence/',
  },
  {
    outputPath: 'revenue-operations/index.html',
    pathname: '/revenue-operations/',
  },
  {
    outputPath: 'business-ai-harness/index.html',
    pathname: '/business-ai-harness/',
  },
  {
    outputPath: 'agentic-engineering-training/index.html',
    pathname: '/agentic-engineering-training/',
  },
  {
    outputPath: 'agent-evaluation/index.html',
    pathname: '/agent-evaluation/',
  },
]

const routeHeadings = [
  { pathname: '/', title: siteContent.hero.title },
  ...landingPages.map(({ hero, path }) => ({
    pathname: path,
    title: hero.title,
  })),
]

function h1Content(markup: string) {
  const match = markup.match(/<h1\b[^>]*>(.*?)<\/h1>/s)

  expect(match, 'rendered markup should contain an H1').not.toBeNull()
  return match?.[1]
}

function h1Text(markup: string) {
  return (h1Content(markup) ?? '').replace(/<[^>]+>/g, '')
}

describe('SSR prerender entry', () => {
  it('covers exactly the nine canonical output routes', () => {
    expect(prerenderRoutes).toEqual(canonicalRoutes)
  })

  it.each(routeHeadings)(
    'renders the route-specific H1 for $pathname',
    ({ pathname, title }) => {
      const markup = render(pathname)

      expect(markup.match(/<h1\b/g)).toHaveLength(1)
      expect(h1Text(markup)).toBe(title)
    },
  )

  it.each(prerenderRoutes)(
    'renders all focused internal links for $pathname',
    ({ pathname }) => {
      const markup = render(pathname)

      for (const { path } of landingPages) {
        expect(markup).toContain(`href="${path}"`)
      }
    },
  )
})
