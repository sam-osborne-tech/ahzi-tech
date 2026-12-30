import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { usePaused } from '../lib/pause'

type FilmOptions = {
  // How long each moment of a run stays, in milliseconds. In the first one the stage is
  // empty.
  moments: readonly number[]
  opensAt?: number
  runs?: number
}

type Place = {
  moment: number
  run: number
  take: number
}

// A film is on screen when this share of it is, or when it fills half of a small screen.
const shareInView = 0.35
const shareOfScreen = 0.5
const stillQuery = '(prefers-reduced-motion: reduce)'

function onMotionChange(listener: () => void) {
  const query = window.matchMedia(stillQuery)
  query.addEventListener('change', listener)

  return () => query.removeEventListener('change', listener)
}

function onVisibilityChange(listener: () => void) {
  document.addEventListener('visibilitychange', listener)

  return () => document.removeEventListener('visibilitychange', listener)
}

// False in the prerendered page, so that it holds the finished picture.
function useMotionAllowed() {
  return useSyncExternalStore(
    onMotionChange,
    () => !window.matchMedia(stillQuery).matches,
    () => false,
  )
}

function useTabVisible() {
  return useSyncExternalStore(onVisibilityChange, () => !document.hidden, () => false)
}

function isOnScreen({ intersectionRatio, intersectionRect, rootBounds }: IntersectionObserverEntry) {
  if (intersectionRatio >= shareInView) return true

  return rootBounds !== null && intersectionRect.height >= rootBounds.height * shareOfScreen
}

function useInView(ref: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => setInView(isOnScreen(entries[entries.length - 1])),
      { threshold: [0.05, 0.1, 0.2, shareInView, 0.6] },
    )
    observer.observe(element)

    return () => observer.disconnect()
  }, [ref])

  return inView
}

function setMoving(element: HTMLElement | null, moving: boolean) {
  element?.getAnimations({ subtree: true }).forEach((animation) => {
    if (!moving) animation.pause()
    else if (animation.playState === 'paused') animation.play()
  })
}

function placeAfter({ moment, run, take }: Place, moments: number, runs: number): Place {
  if (moment < moments - 1) return { moment: moment + 1, run, take }

  return { moment: 0, run: (run + 1) % runs, take: take + 1 }
}

// The one clock of all films. It moves a film from one moment to the next, and only while
// the film is on screen, the tab is visible, nothing is paused and motion is allowed. The
// stylesheet does the moving in between.
export function useFilm({ moments, opensAt = 0, runs = 1 }: FilmOptions) {
  const ref = useRef<HTMLElement>(null)
  const spent = useRef({ of: '', time: 0 })
  const [place, setPlace] = useState<Place>({ moment: 0, run: opensAt, take: 0 })
  const [waitsAt, setWaitsAt] = useState(moments.length)
  const allowed = useMotionAllowed()
  const inView = useInView(ref)
  const paused = usePaused()
  const tabVisible = useTabVisible()

  const last = moments.length - 1
  const live = allowed && inView && tabVisible && !paused
  const { moment, run, take } = place
  const waits = moment >= waitsAt

  useEffect(() => {
    if (!live || waits) return

    const of = `${take} ${moment}`
    if (spent.current.of !== of) spent.current = { of, time: 0 }
    const from = performance.now()
    const timer = window.setTimeout(
      () => setPlace((now) => placeAfter(now, moments.length, runs)),
      moments[moment] - spent.current.time,
    )

    return () => {
      window.clearTimeout(timer)
      spent.current.time += performance.now() - from
    }
  }, [live, moment, moments, runs, take, waits])

  useEffect(() => {
    if (!live) return

    const element = ref.current
    setMoving(element, true)

    return () => setMoving(element, false)
  }, [live])

  // While nothing moves, a run is shown as it ends.
  const choose = useCallback(
    (next: number) =>
      setPlace((now) => ({ moment: live ? 0 : last, run: next, take: now.take + 1 })),
    [last, live],
  )
  const goTo = useCallback(
    (next: number) => setPlace((now) => ({ ...now, moment: live ? next : last })),
    [last, live],
  )

  // The film stays at this moment, or goes on if there is none.
  const waitAt = useCallback(
    (next?: number) => setWaitsAt(next ?? moments.length),
    [moments.length],
  )

  // A film that is stopped before it has begun shows how it ends, not an empty stage.
  const shown = allowed && !(paused && moment === 0) ? moment : last
  const begun = allowed && (shown > 0 || take > 0)

  return { begun, choose, goTo, moment: shown, ref, run, take, waitAt }
}
