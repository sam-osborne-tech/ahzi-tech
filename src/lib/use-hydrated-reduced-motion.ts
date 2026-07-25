import { useSyncExternalStore } from 'react'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const noOpUnsubscribe = () => undefined

function reducedMotionSnapshot() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(reducedMotionQuery).matches
  )
}

function subscribeToReducedMotion(onStoreChange: () => void) {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return noOpUnsubscribe
  }

  const mediaQuery = window.matchMedia(reducedMotionQuery)
  mediaQuery.addEventListener?.('change', onStoreChange)

  return () => mediaQuery.removeEventListener?.('change', onStoreChange)
}

export function useHydratedReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    reducedMotionSnapshot,
    () => false,
  )
}
