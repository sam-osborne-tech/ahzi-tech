import { useReducedMotion } from 'motion/react'
import { useSyncExternalStore } from 'react'

const subscribeToHydration = () => () => undefined

export function useHydratedReducedMotion() {
  const reducedMotion = Boolean(useReducedMotion())
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  )

  return hydrated && reducedMotion
}
