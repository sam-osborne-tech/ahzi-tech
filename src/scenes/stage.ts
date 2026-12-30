import { PerspectiveCamera, WebGLRenderer, type Scene, type Texture } from 'three'
import { isPaused, onPauseChange } from '../lib/pause'
import type { Signal } from './scene'
import { lightStudio, type Panel } from './studio'

// The part of the world that the still picture shows, in the plane through the middle of
// the object. A host of another shape shows more of the world, never less.
export type Picture = { bottom: number; top: number; width: number }
export type Pointer = { x: number; y: number }

export type Act = {
  camera: PerspectiveCamera
  dispose: () => void
  // Hears how large one pixel is in the world.
  fit?: (pixel: number) => void
  // Where the picture stays when the host is taller than it: 0 at the bottom, 0.5 in the middle.
  hold: number
  picture: Picture
  play: (seconds: number, pointer: Pointer) => void
  scene: Scene
  send: (signal: Signal | undefined) => void
}
export type Light = { depth: number; map: Texture }
export type CreateAct = (light: Light, renderer: WebGLRenderer) => Act
// What a scene brings along: how to build it, and the lamps it is lit by.
export type Play = { createAct: CreateAct; panels: readonly Panel[] }
export type Stage = { close: () => void; send: Act['send'] }

const maxRatio = { large: 2, small: 1.5 }
// Thin highlights shimmer on plain screens, so those get a picture that is scaled down.
const minRatio = 1.5
const smallScreen = 768
// Screens with 120 pictures a second get every second one. Nothing here moves that fast.
const shortestFrame = 0.012
const longestFrame = 0.05
const fade = { duration: 700, easing: 'ease' }
const slowFrame = 0.024
const watchedFrames = 45
const near = 1
const far = 40

function createRenderer(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context })
  renderer.setClearColor(0x000000, 0)
  return renderer
}

// The eye looks level at a picture that lies off its axis, so upright things stay upright.
export function aim({ camera, fit, hold, picture }: Act, width: number, height: number, ratio: number) {
  const tall = picture.top - picture.bottom
  const scale = Math.max(picture.width / width, tall / height)
  fit?.(scale / ratio)
  const half = (width * scale) / 2
  const low = picture.bottom - (height * scale - tall) * hold - camera.position.y
  const reach = near / camera.position.z
  const [bottom, top] = [low * reach, (low + height * scale) * reach]
  camera.projectionMatrix.makePerspective(-half * reach, half * reach, top, bottom, near, far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

function followPointer(pointer: Pointer) {
  const follow = ({ clientX, clientY, pointerType }: PointerEvent) => {
    if (pointerType !== 'mouse') return
    pointer.x = (clientX / window.innerWidth) * 2 - 1
    pointer.y = (clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', follow, { passive: true })
  return () => window.removeEventListener('pointermove', follow)
}

// Lowers the resolution for good when a machine cannot keep up.
function createPace() {
  let share = 1
  let count = 0
  let sum = 0
  return {
    note(seconds: number) {
      count += 1
      sum += seconds
      if (count < watchedFrames) return false
      const slow = sum / count > slowFrame && share > 0.5
      count = 0
      sum = 0
      if (slow) share *= 0.8
      return slow
    },
    ratio() {
      const most = window.innerWidth < smallScreen ? maxRatio.small : maxRatio.large
      return Math.min(Math.max(window.devicePixelRatio, minRatio), most) * share
    },
  }
}

function watch(host: HTMLElement, onChange: () => void) {
  let onScreen = false
  const seen = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting
    onChange()
  })
  seen.observe(host)
  document.addEventListener('visibilitychange', onChange)
  const forgetPause = onPauseChange(onChange)
  return {
    mayRun: () => onScreen && !document.hidden && !isPaused(),
    stop() {
      seen.disconnect()
      document.removeEventListener('visibilitychange', onChange)
      forgetPause()
    },
  }
}

export function openStage(
  host: HTMLElement,
  context: WebGL2RenderingContext,
  { createAct, panels }: Play,
  onLost: () => void,
): Stage {
  const canvas = context.canvas as HTMLCanvasElement
  const renderer = createRenderer(canvas, context)
  const light = lightStudio(renderer, panels)
  const act = createAct({ depth: light.texture.mipmaps.length - 1, map: light.texture }, renderer)
  const pace = createPace()
  const pointer = { x: 0, y: 0 }
  const forgetPointer = followPointer(pointer)
  let closed = false
  let covered = false
  let frame = 0
  let last = 0

  const draw = () => renderer.render(act.scene, act.camera)
  const fit = () => {
    const { clientHeight, clientWidth } = host
    if (!clientHeight || !clientWidth) return
    const ratio = pace.ratio()
    renderer.setPixelRatio(ratio)
    renderer.setSize(clientWidth, clientHeight, false)
    aim(act, clientWidth, clientHeight, ratio)
    draw()
  }
  const step = (now: number) => {
    frame = requestAnimationFrame(step)
    const seconds = (now - last) / 1000
    if (seconds < shortestFrame) return
    last = now
    act.play(Math.min(seconds, longestFrame), pointer)
    if (seconds < longestFrame * 4 && pace.note(seconds)) fit()
    else draw()
  }
  const decide = () => {
    cancelAnimationFrame(frame)
    if (closed || !covered || !watcher.mayRun()) return
    last = performance.now()
    frame = requestAnimationFrame(step)
  }
  const watcher = watch(host, decide)
  const sizes = new ResizeObserver(() => covered && fit())

  const close = () => {
    if (closed) return
    closed = true
    cancelAnimationFrame(frame)
    watcher.stop()
    sizes.disconnect()
    forgetPointer()
    canvas.removeEventListener('webglcontextlost', lose)
    canvas.remove()
    delete host.dataset.live
    act.dispose()
    light.dispose()
    renderer.dispose()
    if (!context.isContextLost()) renderer.forceContextLoss()
  }
  const lose = () => {
    close()
    onLost()
  }

  // Nothing moves until the canvas covers the still picture.
  const reveal = () => {
    canvas.animate([{ opacity: 0 }, { opacity: 1 }], fade).onfinish = () => {
      if (closed) return
      covered = true
      host.dataset.live = 'yes'
      fit()
      decide()
    }
  }

  canvas.addEventListener('webglcontextlost', lose)
  act.play(0, pointer)
  renderer.compileAsync(act.scene, act.camera).then(() => {
    if (closed) return
    host.append(canvas)
    fit()
    sizes.observe(host)
    reveal()
  }, lose)

  return { close, send: act.send }
}
