import { useEffect, type RefObject } from 'react'
import { createClearing, type Box } from '../lib/clearing'
import {
  createBuffers,
  drawEngraving,
  type EngravingView,
  type Inks,
  type Subject,
  type Surface,
} from '../lib/engraving'
import { freeInk, lineInk, litInk, readInk } from '../lib/ink'
import { isPaused, onPauseChange } from '../lib/motion'
import { plans, type EngravingKind, type PlatePlan } from '../lib/plates'
import type { Site } from '../lib/surfaces'

type OnTime = (time: number) => void

type Stage = {
  canvas: HTMLCanvasElement
  context: CanvasRenderingContext2D
  frame: number
  host: HTMLElement
  onTime?: OnTime
  plan: PlatePlan
  pointer: { active: boolean; x: number; y: number }
  ratio: number
  subject: Subject | null
  view: EngravingView
}

const clearedSelector = '[data-clears] > *'
const cutDuration = 2200
const finestInk = 0.5
const firstSight = 0.35
const lightEase = 0.07
const marginShare = 0.08
const maxPixelRatio = 2
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const longestStep = 100
const stationSelector = '[data-station]'

function mixInks({ canvas, context }: Stage, { blend }: Surface): Inks {
  const lit = readInk(canvas, litInk)
  const plain = readInk(canvas, lineInk)
  if (!blend) return { lit, plain }

  const [from, to] = blend
  const mixed = context.createLinearGradient(0, from, 0, to)
  mixed.addColorStop(0, readInk(canvas, freeInk))
  mixed.addColorStop(1, plain)
  return { lit, plain: mixed }
}

function createSubject(stage: Stage): Subject {
  const { createSurface, plate } = stage.plan
  const site = measureSite(stage)
  const surface = createSurface(site)
  return {
    buffers: createBuffers(site.width, plate.sample),
    inks: mixInks(stage, surface),
    plate,
    surface,
    taper: createClearing(site.width, site.height, measureWords(stage)),
  }
}

function createView(gap: number): EngravingView {
  return {
    cut: 0,
    finest: finestInk,
    gap,
    height: 0,
    lightX: -0.45,
    lightY: -0.6,
    time: 0,
    touch: { force: 0, x: 0, y: 0 },
    width: 0,
  }
}

function createStage(canvas: HTMLCanvasElement, plan: PlatePlan, onTime?: OnTime): Stage | null {
  const context = canvas.getContext('2d')
  const host = canvas.closest<HTMLElement>('[data-engraved]')
  if (!context || !host) return null

  return {
    canvas,
    context,
    frame: 0,
    host,
    onTime,
    plan,
    pointer: { active: false, x: 0, y: 0 },
    ratio: 0,
    subject: null,
    view: createView(plan.gap),
  }
}

// The words that share the plate, each with the margin beside it. The page header
// is fixed to the top of the window, which is where a pinned plate sits too.
function measureWords({ canvas, plan }: Stage): Box[] {
  if (!plan.clears) return []

  const { left, top, width } = canvas.getBoundingClientRect()
  return [...document.querySelectorAll(clearedSelector)].map((element) => {
    const box = element.getBoundingClientRect()
    const shift = element.closest('header') ? 0 : top
    return {
      bottom: box.bottom - shift,
      left: box.left - left < width * marginShare ? -width : box.left - left,
      right: box.right - left,
      top: box.top - shift,
    }
  })
}

// The plate may reach past the box its drawing belongs in.
function measureSite({ canvas, view }: Stage): Site {
  const { left, top } = canvas.getBoundingClientRect()
  const scene = canvas.parentElement ?? canvas
  const boxOf = (element: Element): Box => {
    const box = element.getBoundingClientRect()
    return {
      bottom: box.bottom - top,
      left: box.left - left,
      right: box.right - left,
      top: box.top - top,
    }
  }
  const stations = [...scene.querySelectorAll(stationSelector)].map(boxOf)
  return { bounds: boxOf(scene), gap: view.gap, height: view.height, stations, width: view.width }
}

function pixelRatio() {
  return Math.min(window.devicePixelRatio || 1, maxPixelRatio)
}

function resizeStage(stage: Stage) {
  const { canvas, context, view } = stage
  const ratio = pixelRatio()

  stage.ratio = ratio
  view.width = canvas.clientWidth
  view.height = canvas.clientHeight
  // The coarser the screen, the sooner a fine line breaks into dots.
  view.finest = finestInk / ratio ** 2
  canvas.width = Math.round(view.width * ratio)
  canvas.height = Math.round(view.height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  stage.subject = view.width > 0 && view.height > 0 ? createSubject(stage) : null
}

function drawStage({ context, subject, view }: Stage) {
  if (subject) drawEngraving(context, subject, view)
}

// The light follows the pointer and otherwise circles slowly.
function moveLight({ pointer, view }: Stage) {
  const angle = view.time * 0.00016
  const { height, touch, width } = view
  const x = pointer.active ? (pointer.x / width) * 1.6 - 0.8 : -0.45 + Math.cos(angle) * 0.3
  const y = pointer.active ? (pointer.y / height) * 1.6 - 0.8 : -0.6 + Math.sin(angle) * 0.2
  view.lightX += (x - view.lightX) * lightEase
  view.lightY += (y - view.lightY) * lightEase
  touch.force = pointer.active ? 1 : 0
  if (pointer.active) Object.assign(touch, { x: pointer.x, y: pointer.y })
}

// The clock of a plate stands still while the plate is off screen. Its lines are cut
// in as it starts.
function runStage(stage: Stage) {
  const { view } = stage
  let last = 0
  const step = (now: number) => {
    const elapsed = last === 0 ? 0 : Math.min(now - last, longestStep)
    last = now
    view.time += elapsed
    view.cut = Math.min(view.cut + elapsed / cutDuration, 1)
    if (stage.ratio !== pixelRatio()) resizeStage(stage)
    moveLight(stage)
    drawStage(stage)
    stage.onTime?.(view.time)
    stage.frame = window.requestAnimationFrame(step)
  }
  if (stage.frame === 0) stage.frame = window.requestAnimationFrame(step)
}

function pauseStage(stage: Stage) {
  if (stage.frame !== 0) window.cancelAnimationFrame(stage.frame)
  stage.frame = 0
}

// A plate that has not started and may not move is shown finished.
function finishStage(stage: Stage) {
  const { plan, view } = stage
  if (view.cut > 0) return
  view.cut = 1
  view.time = plan.still
  drawStage(stage)
}

// A plate starts when a good part of it can be seen, so nobody misses the beginning.
function mayRun({ view }: Stage, entry: IntersectionObserverEntry) {
  const { boundingClientRect, intersectionRatio, isIntersecting } = entry
  const begun = view.cut > 0 || boundingClientRect.top <= 0
  return isIntersecting && (begun || intersectionRatio >= firstSight)
}

function watchVisibility(stage: Stage) {
  let visible = false
  const update = () => {
    if (visible && !isPaused()) return runStage(stage)
    pauseStage(stage)
    if (visible) finishStage(stage)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      visible = mayRun(stage, entries[entries.length - 1])
      update()
    },
    { threshold: [0, firstSight] },
  )
  const stopListening = onPauseChange(update)
  observer.observe(stage.canvas)
  return () => {
    observer.disconnect()
    stopListening()
  }
}

function watchSize(stage: Stage) {
  const resize = () => {
    resizeStage(stage)
    if (stage.frame === 0 && stage.view.cut > 0) drawStage(stage)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(stage.canvas)
  void document.fonts?.ready.then(resize)
  return () => observer.disconnect()
}

function trackPointer({ canvas, host, pointer }: Stage) {
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const rect = canvas.getBoundingClientRect()
    pointer.active = true
    pointer.x = event.clientX - rect.left
    pointer.y = event.clientY - rect.top
  }
  const leave = () => {
    pointer.active = false
  }

  host.addEventListener('pointermove', move)
  host.addEventListener('pointerleave', leave)
  return () => {
    host.removeEventListener('pointermove', move)
    host.removeEventListener('pointerleave', leave)
  }
}

// Reduced motion gets one finished, still plate. Otherwise the plate starts on first
// sight and only runs while it is on screen.
export function useEngraving(
  ref: RefObject<HTMLCanvasElement | null>,
  kind: EngravingKind,
  onTime?: OnTime,
) {
  useEffect(() => {
    const stage = ref.current && createStage(ref.current, plans[kind], onTime)
    if (!stage) return

    const cleanups = [watchSize(stage)]
    if (window.matchMedia(reducedMotionQuery).matches) finishStage(stage)
    else cleanups.push(watchVisibility(stage), trackPointer(stage))
    return () => {
      pauseStage(stage)
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [kind, onTime, ref])
}
