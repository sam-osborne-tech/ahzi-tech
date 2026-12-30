import { isPaused, onPauseChange } from '../lib/pause'
import type { SceneKind, Signal } from './scene'
import type { Stage } from './stage'

// Decides when a scene may take the place of its still picture. This part comes with the
// page. Everything that needs three.js is loaded only when a scene really starts.
export type Show = { end: () => void; send: (signal: Signal | undefined) => void }

const load = {
  globe: () => import('./globe-scene'),
  mark: () => import('./mark-scene'),
}
const calmQuery = '(prefers-reduced-motion: reduce)'
const nearby = '50% 0px'
const maxLosses = 3
const contextOptions: WebGLContextAttributes = {
  alpha: true,
  antialias: true,
  // Without a graphics card the still picture is the better one.
  failIfMajorPerformanceCaveat: true,
  powerPreference: 'default',
  premultipliedAlpha: true,
}

function createContext() {
  const canvas = document.createElement('canvas')
  canvas.className = 'scene-canvas'
  return canvas.getContext('webgl2', contextOptions)
}

export function startShow(host: HTMLElement, kind: SceneKind): Show {
  const calm = window.matchMedia(calmQuery)
  let failed = false
  let isNear = false
  let losses = 0
  let opening = false
  let over = false
  let signal: Signal | undefined
  let stage: Stage | undefined

  const wanted = () => !over && !failed && isNear && !calm.matches

  const close = () => {
    stage?.close()
    stage = undefined
  }

  const lose = () => {
    stage = undefined
    losses += 1
    failed = losses >= maxLosses
    decide()
  }

  const open = async () => {
    opening = true
    try {
      const { openScene } = await load[kind]()
      const context = wanted() ? createContext() : null
      if (context) {
        stage = openScene(host, context, lose)
        stage.send(signal)
      } else if (wanted()) failed = true
    } catch {
      failed = true
    }
    opening = false
  }

  const decide = () => {
    if (!wanted()) close()
    else if (!stage && !opening && !isPaused()) void open()
  }

  // Once it has been near, a scene stays and only rests while it is out of sight.
  const approach = new IntersectionObserver(
    (entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return
      isNear = true
      approach.disconnect()
      decide()
    },
    { rootMargin: nearby },
  )
  approach.observe(host)
  calm.addEventListener('change', decide)
  const forgetPause = onPauseChange(decide)

  return {
    end() {
      over = true
      approach.disconnect()
      calm.removeEventListener('change', decide)
      forgetPause()
      close()
    },
    send(next) {
      signal = next
      stage?.send(next)
    },
  }
}
