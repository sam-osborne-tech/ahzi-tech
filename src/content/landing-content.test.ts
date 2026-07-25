import { describe, expect, it } from 'vitest'
import { landingForPath, landingPages } from './landing-content'

describe('landing content routing', () => {
  it.each(landingPages)('maps $path to $id', ({ id, path }) => {
    expect(landingForPath(path)?.id).toBe(id)
    expect(landingForPath(path.slice(0, -1))?.id).toBe(id)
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
    }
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
