import { useSyncExternalStore } from 'react'

const neverChanges = () => () => undefined

// False in the prerendered page and until its script has taken over, then true.
export function useHydrated() {
  return useSyncExternalStore(neverChanges, () => true, () => false)
}
