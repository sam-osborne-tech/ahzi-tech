// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Badge } from './badge'
import { Button } from './button'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('UI primitives', () => {
  it('preserves button variants, focus treatment, and disabled semantics', () => {
    const markup = renderToStaticMarkup(
      <Button disabled href="#contact" size="sm" variant="outline">
        Review a workflow
      </Button>,
    )

    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain('data-slot="button"')
    expect(markup).not.toContain('href=')
    expect(markup).toContain('tabindex="-1"')
    expect(markup).toContain('focus-visible:ring-2')
    expect(markup).toContain('h-9 px-3')
    expect(markup).toContain('border-transparent')
    expect(markup).toContain('bg-[var(--surface-raised)]')
  })

  it('prevents disabled button activation', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()

    render(
      <Button disabled href="#contact" onClick={onClick}>
        Review a workflow
      </Button>,
    )

    const button = screen.getByText('Review a workflow')
    await user.click(button)

    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).not.toHaveAttribute('href')
    expect(onClick).not.toHaveBeenCalled()
    expect(window.location.hash).toBe('')
  })

  it('renders the shared badge treatment with caller classes', () => {
    const markup = renderToStaticMarkup(<Badge className="campaign-badge">Signal</Badge>)

    expect(markup).toContain('data-slot="badge"')
    expect(markup).toContain('campaign-badge')
    expect(markup).toContain('uppercase')
    expect(markup).toContain('Signal')
  })

  it('gives every native button consistent pressed and disabled feedback', () => {
    const styles = readFileSync('src/index.css', 'utf8')

    expect(styles).toContain('.arcade-shell button:not(:disabled):active')
    expect(styles).toContain('translate: 0 1px')
    expect(styles).toContain('.arcade-shell button:disabled')
    expect(styles).toContain('cursor: not-allowed')
  })
})
