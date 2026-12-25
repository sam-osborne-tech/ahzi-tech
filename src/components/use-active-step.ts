import { useEffect, useState, type RefObject } from 'react'

const stagedQuery = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)'
const centerLine = '-50% 0px -50% 0px'

// The last step whose top has passed the middle of the viewport, counted from 1.
function stepAtCenter(items: Element[]) {
  const center = window.innerHeight / 2
  let step = 1
  items.forEach((item, index) => {
    if (item.getBoundingClientRect().top <= center) step = index + 1
  })
  return step
}

// On wide screens with motion allowed, reports which step the reader is on so
// the document beside the steps can be written in stages. Elsewhere it reports
// nothing and the whole document shows.
export function useActiveStep(listRef: RefObject<HTMLElement | null>) {
  const [step, setStep] = useState<number | null>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list || !window.matchMedia(stagedQuery).matches) return

    const items = [...list.children]
    const observer = new IntersectionObserver(() => setStep(stepAtCenter(items)), {
      rootMargin: centerLine,
    })
    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [listRef])

  return step
}
