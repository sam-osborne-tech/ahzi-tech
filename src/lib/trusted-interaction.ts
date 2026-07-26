/**
 * Shared "a real person is driving this page" signal.
 *
 * One watcher backs both the mailto guard and the posted-submission guard so the
 * two cannot disagree. A scripted submit that never produced a trusted pointer or
 * key event is rejected before anything leaves the browser.
 */

const trustedInteractionDelayMs = 900
const watchedEvents = ['pointerdown', 'keydown', 'click'] as const

let watcherCount = 0
let sawTrustedInteraction = false
let readyAt = 0

function markTrustedInteraction(event: Event) {
  if (event.isTrusted) sawTrustedInteraction = true
}

/**
 * Begins watching for trusted interaction. Reference counted so several consumers
 * can share one watcher; returns the matching stop function.
 */
export function startTrustedInteractionWatch() {
  watcherCount += 1

  if (watcherCount === 1) {
    sawTrustedInteraction = false
    readyAt = window.performance.now()
    window.addEventListener('pointerdown', markTrustedInteraction, { passive: true })
    window.addEventListener('keydown', markTrustedInteraction)
    window.addEventListener('click', markTrustedInteraction)
  }

  let stopped = false
  return function stopTrustedInteractionWatch() {
    if (stopped) return
    stopped = true
    watcherCount -= 1
    if (watcherCount > 0) return

    for (const eventName of watchedEvents) {
      window.removeEventListener(eventName, markTrustedInteraction)
    }
    sawTrustedInteraction = false
  }
}

/**
 * True once a trusted interaction has happened and the page has been settled long
 * enough that an instant scripted submit cannot pass.
 */
export function hasTrustedInteraction() {
  if (!sawTrustedInteraction) return false
  return window.performance.now() - readyAt >= trustedInteractionDelayMs
}
