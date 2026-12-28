// A tool on the page can offer the contact form something to send.
type Listener = (draft: string) => void

const listeners = new Set<Listener>()

export function offerLeadDraft(draft: string) {
  listeners.forEach((listener) => listener(draft))
}

export function onLeadDraft(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
