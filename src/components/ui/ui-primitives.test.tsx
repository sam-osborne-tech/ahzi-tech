import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Badge } from './badge'
import { Button } from './button'

describe('UI primitives', () => {
  it('preserves button variants, focus treatment, and disabled semantics', () => {
    const markup = renderToStaticMarkup(
      <Button disabled href="#contact" size="sm" variant="outline">
        Review a workflow
      </Button>,
    )

    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain('data-slot="button"')
    expect(markup).toContain('focus-visible:ring-2')
    expect(markup).toContain('h-9 px-3')
    expect(markup).toContain('border-[var(--line)]')
  })

  it('renders the shared badge treatment with caller classes', () => {
    const markup = renderToStaticMarkup(<Badge className="campaign-badge">Signal</Badge>)

    expect(markup).toContain('data-slot="badge"')
    expect(markup).toContain('campaign-badge')
    expect(markup).toContain('uppercase')
    expect(markup).toContain('Signal')
  })
})
