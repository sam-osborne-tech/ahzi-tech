// Runs the callback at most once per animation frame while the page scrolls or
// resizes, and returns the function that stops it.
export function onScrollFrame(callback: () => void) {
  let frame = 0
  const run = () => {
    frame = 0
    callback()
  }
  const request = () => {
    if (frame === 0) frame = window.requestAnimationFrame(run)
  }

  window.addEventListener('scroll', request, { passive: true })
  window.addEventListener('resize', request)
  return () => {
    window.removeEventListener('scroll', request)
    window.removeEventListener('resize', request)
    if (frame !== 0) window.cancelAnimationFrame(frame)
  }
}
