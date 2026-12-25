// One switch for everything on the page that moves by itself.
const listeners = new Set<() => void>()
let paused = false

export function isPaused() {
  return paused
}

export function togglePause() {
  paused = !paused
  listeners.forEach((listener) => listener())
}

export function onPauseChange(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
