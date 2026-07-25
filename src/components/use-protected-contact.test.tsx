// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useProtectedContact } from './use-protected-contact'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('useProtectedContact', () => {
  it('accepts a trusted device-independent click and rejects a synthetic one', () => {
    let currentTime = 0
    let clickListener: EventListener | undefined
    const nativeAddEventListener = window.addEventListener.bind(window)
    const nativeRemoveEventListener = window.removeEventListener.bind(window)

    vi.spyOn(window.performance, 'now').mockImplementation(() => currentTime)
    vi.spyOn(window, 'addEventListener').mockImplementation(
      (type, listener, options) => {
        if (type === 'click') clickListener = listener as EventListener
        nativeAddEventListener(type, listener, options)
      },
    )
    const removeEventListener = vi
      .spyOn(window, 'removeEventListener')
      .mockImplementation((type, listener, options) => {
        nativeRemoveEventListener(type, listener, options)
      })

    const { result, unmount } = renderHook(() => useProtectedContact())
    expect(clickListener).toBeDefined()

    currentTime = 1_000
    act(() => {
      clickListener?.({ isTrusted: false } as Event)
    })

    let prepared = true
    act(() => {
      prepared = result.current.prepareLeadDraft(window.location.href)
    })
    expect(prepared).toBe(false)
    expect(result.current.contactNotice).toBe(
      'Give the page a moment, then use the contact button again.',
    )

    act(() => {
      clickListener?.({ isTrusted: true } as Event)
      prepared = result.current.prepareLeadDraft(window.location.href)
    })
    expect(prepared).toBe(true)
    expect(result.current.contactNotice).toBe('')

    unmount()
    expect(removeEventListener).toHaveBeenCalledWith('click', clickListener)
  })
})
