import { useCallback, useEffect, useState } from 'react'
import {
  hasTrustedInteraction,
  startTrustedInteractionWatch,
} from '../lib/trusted-interaction'

const retryNotice = 'Not sent yet. Give the page a moment, then send it again.'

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
