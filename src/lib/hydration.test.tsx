// @vitest-environment jsdom

import { StrictMode } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import '@testing-library/jest-dom/vitest'
import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { siteContent } from '../content/site-content'
import { prerenderRoutes, render } from '../entry-server'

type HydrationResult = {
  container: HTMLDivElement
  recoverableErrors: unknown[]
  root: Root
}

function stubReducedMotionPreference(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      addEventListener: vi.fn(),
      addListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
      matches:
        query === '(prefers-reduced-motion: reduce)' ? matches : false,
      media: query,
      onchange: null,
      removeEventListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  )
}

async function hydrateRoute(
  pathname: string,
  hash = '',
  {
    clientReducedMotion = false,
    serverPathname = pathname,
  }: {
    clientReducedMotion?: boolean
    serverPathname?: string
  } = {},
): Promise<HydrationResult> {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  stubReducedMotionPreference(clientReducedMotion)
  window.history.replaceState(null, '', `${pathname}${hash}`)
  const container = document.createElement('div')
  container.innerHTML = render(serverPathname)
  document.body.append(container)
  const recoverableErrors: unknown[] = []
  let root: Root | undefined

  await act(async () => {
    root = hydrateRoot(
      container,
      <StrictMode>
        <App pathname={pathname} />
      </StrictMode>,
      {
        onRecoverableError: (error) => {
          recoverableErrors.push(error)
        },
      },
    )
  })

  if (!root) throw new Error('Hydration root was not created')
  return { container, recoverableErrors, root }
}

async function unmountRoot(root: Root) {
  await act(async () => {
    root.unmount()
  })
}

afterEach(() => {
  document.body.replaceChildren()
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('SSR hydration', () => {
  it.each(prerenderRoutes)(
    'hydrates $pathname without recoverable errors',
    async ({ pathname }) => {
      const { recoverableErrors, root } = await hydrateRoute(pathname)

      expect(recoverableErrors).toEqual([])
      await unmountRoot(root)
    },
  )

  it.each(prerenderRoutes.filter(({ pathname }) => pathname !== '/'))(
    'hydrates the $pathname index.html alias against its prerendered route',
    async ({ pathname }) => {
      const aliasPathname = `${pathname}index.html`
      const { recoverableErrors, root } = await hydrateRoute(aliasPathname, '', {
        serverPathname: pathname,
      })

      expect(recoverableErrors).toEqual([])
      await unmountRoot(root)
    },
  )

  it('hydrates before applying a reduced-motion client preference', async () => {
    const { recoverableErrors, root } = await hydrateRoute('/', '', {
      clientReducedMotion: true,
    })

    await waitFor(() => {
      expect(
        document.querySelector(
          '[aria-label="Automatic headline rotation is off because reduced motion is enabled"]',
        ),
      ).toBeDisabled()
    })
    expect(recoverableErrors).toEqual([])
    await unmountRoot(root)
  })

  it.each([
    {
      expectedId: 'offering-production-agent',
      hash: '#offering-production-agent',
      label: 'offering',
    },
    {
      expectedId: 'offering-document-intelligence',
      hash: '#offering-document-intelligence-slide',
      label: 'offering slide',
    },
  ])(
    'hydrates before applying the direct $label hash',
    async ({ expectedId, hash }) => {
      const { container, recoverableErrors, root } = await hydrateRoute('/', hash)

      await waitFor(() => {
        expect(
          container.querySelector(`[role="tabpanel"]#${expectedId}`),
        ).not.toHaveAttribute('hidden')
      })
      expect(recoverableErrors).toEqual([])
      await unmountRoot(root)
    },
  )

  it.each(siteContent.useCases.items.map(({ id }) => id))(
    'hydrates a direct workflow link to %s without a picker',
    async (workflowId) => {
      const { container, recoverableErrors, root } = await hydrateRoute(
        '/',
        `#${workflowId}`,
      )
      const workflow = container.querySelector(`#${workflowId}`)

      expect(workflow).not.toBeNull()
      expect(workflow).toBeVisible()
      expect(workflow?.closest('[role="tabpanel"]')).toBeNull()
      expect(recoverableErrors).toEqual([])
      await unmountRoot(root)
    },
  )
})
