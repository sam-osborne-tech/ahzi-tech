import { useCallback, useEffect, useState } from 'react'
import {
  hasTrustedInteraction,
  startTrustedInteractionWatch,
} from '../lib/trusted-interaction'

const retryNotice = 'Give the page a moment, then use the contact button again.'

export function useProtectedContact() {
  const [contactNotice, setContactNotice] = useState('')

  useEffect(() => startTrustedInteractionWatch(), [])

  const prepareLeadDraft = useCallback((mailTo: string) => {
    if (!hasTrustedInteraction()) {
      setContactNotice(retryNotice)
      return false
    }

    setContactNotice('')
    window.location.href = mailTo
    return true
  }, [])

  return { contactNotice, prepareLeadDraft }
}
