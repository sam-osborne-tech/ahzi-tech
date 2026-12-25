import { useEffect, type RefObject } from 'react'
import { onScrollFrame } from '../lib/scroll-frame'

// The first screen shows through the header until it starts to move up.
function showsThrough() {
  const screen = document.querySelector('main [data-clear]')
  return screen !== null && Math.round(screen.getBoundingClientRect().top) >= 0
}

// Fixes the header in place once the page is live. Without script it stays at the top
// of the page.
export function useLiveHeader(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const header = ref.current
    if (!header) return

    const update = () => header.toggleAttribute('data-clear', showsThrough())
    header.dataset.live = 'true'
    update()
    return onScrollFrame(update)
  }, [ref])
}
