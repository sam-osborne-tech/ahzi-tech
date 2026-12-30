import { useEffect, type RefObject } from 'react'
import {
  createBuffers,
  drawEngraving,
  type EngravingView,
  type Inks,
  type Subject,
} from '../lib/engraving'
import { isPaused, onPauseChange } from '../lib/pause'
import { plans, type EngravingKind, type PlatePlan } from '../lib/plates'

type Stage = {
  canvas: HTMLCanvasElement
  context: CanvasRenderingContext2D
  frame: number
  host: HTMLElement
  plan: PlatePlan
  pointer: { active: boolean; x: number; y: number }
  ratio: number
  subject: Subject | null
  view: EngravingView
}

const cutDuration = 2200
const finestInk = 0.5
const firstSight = 0.35
const lightEase = 0.07
const longestStep = 100
const maxPixelRatio = 2
const mostPixels = 5_200_000
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

// The inks come from the stylesheet, so every colour lives there.
function readInks({ canvas }: Stage): Inks {
  const style = window.getComputedStyle(canvas)
  return {
    lit: style.getPropertyValue('--engraving-lit'),
    plain: style.getPropertyValue('--engraving'),
  }
}

function createSubject(stage: Stage): Subject {
  const { createSurface, plate } = stage.plan
  const { gap, height, width } = stage.view
  return {
    buffers: createBuffers(width, plate.sample),
    inks: readInks(stage),
    plate,
    surface: createSurface({ gap, height, width }),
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
    width: 0,
  }
}

function createStage(canvas: HTMLCanvasElement, plan: PlatePlan): Stage | null {
  const context = canvas.getContext('2d')
  const host = canvas.closest('section')
  if (!context || !host) return null

  return {
    canvas,
    context,
    frame: 0,
    host,
    plan,
    pointer: { active: false, x: 0, y: 0 },
    ratio: 0,
    subject: null,
    view: createView(plan.gap),
  }
}

// A large window gets a coarser plate, so its memory stays small.
function pixelRatio({ canvas }: Stage) {
  const area = Math.max(canvas.clientWidth * canvas.clientHeight, 1)
  return Math.min(window.devicePixelRatio || 1, maxPixelRatio, Math.sqrt(mostPixels / area))
}

function resizeStage(stage: Stage) {
  const { canvas, context, view } = stage
  const ratio = pixelRatio(stage)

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
  const { height, width } = view
  const x = pointer.active ? (pointer.x / width) * 1.6 - 0.8 : -0.45 + Math.cos(angle) * 0.3
  const y = pointer.active ? (pointer.y / height) * 1.6 - 0.8 : -0.6 + Math.sin(angle) * 0.2
  view.lightX += (x - view.lightX) * lightEase
  view.lightY += (y - view.lightY) * lightEase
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
    if (stage.ratio !== pixelRatio(stage)) resizeStage(stage)
    moveLight(stage)
    drawStage(stage)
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
export function useEngraving(ref: RefObject<HTMLCanvasElement | null>, kind: EngravingKind) {
  useEffect(() => {
    const stage = ref.current && createStage(ref.current, plans[kind])
    if (!stage) return

    const cleanups = [watchSize(stage)]
    if (window.matchMedia(reducedMotionQuery).matches) finishStage(stage)
    else cleanups.push(watchVisibility(stage), trackPointer(stage))
    return () => {
      pauseStage(stage)
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [kind, ref])
}
