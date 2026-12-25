import type { Box } from './clearing'
import type { Line, Surface } from './engraving'

// The plate a surface is made for, the box on it that the drawing has to itself, and
// the words the drawing is built around.
export type Site = {
  bounds: Box
  gap: number
  height: number
  stations: readonly Box[]
  width: number
}

export type SurfaceFactory = (site: Site) => Surface

// The profile of one fold, with a broad front and a tight valley, looked up instead of
// worked out at every point.
const foldSteps = 1024
const foldProfile = Float32Array.from(
  { length: foldSteps },
  (_, step) => Math.sin((Math.PI * step) / foldSteps) ** 0.85,
)

function foldAt(across: number) {
  return foldProfile[Math.floor((across - Math.floor(across)) * foldSteps)]
}

type Curtain = {
  drift: number
  fold: number
  height: number
  sway: number
}

// The folds lean as they fall, and get deeper.
function hang({ drift, fold, height, sway }: Curtain, y: number, { heights, sample }: Line) {
  const down = y / height
  const lean = 0.25 * Math.sin(down * 2.6 + 0.4 + sway) + 0.58 * down + drift
  const depth = fold * 0.23 * (0.55 + 0.6 * down)
  for (let k = 0; k < heights.length; k += 1) {
    const across = (k * sample) / fold
    const swell = Math.sin(across * 1.25 - down * 1.7 + 1.3 + sway)
    heights[k] = depth * (1.1 * foldAt(across + lean) + 0.55 * swell)
  }
}

// A hanging curtain that drifts sideways.
export const createDrape: SurfaceFactory = ({ height, width }) => {
  const fold = Math.min(Math.max(width * 0.3, 200), 460)
  const curtain: Curtain = { drift: 0, fold, height, sway: 0 }

  return {
    fillLine: (y, line) => hang(curtain, y, line),
    prepare: (time) => {
      curtain.drift = time * 0.00002
      curtain.sway = time * 0.00023
    },
  }
}
