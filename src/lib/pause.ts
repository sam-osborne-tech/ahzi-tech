import { useSyncExternalStore } from 'react'

// One switch for everything on the page that moves by itself.
const listeners = new Set<() => void>()
let paused = false

export function isPaused() {
  return paused
}

export function onPauseChange(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function togglePause() {
  paused = !paused
  listeners.forEach((listener) => listener())
}

export function usePaused() {
  return useSyncExternalStore(onPauseChange, isPaused, () => false)
}
