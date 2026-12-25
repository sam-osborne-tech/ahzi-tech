import { smooth, type Line } from './engraving'
import type { SurfaceFactory } from './surfaces'
import { itemAt, ringTurns } from './turns'

type Point = readonly [x: number, y: number]

// `head` is the angle the light has reached on the ring that has its turn.
type Rings = {
  centres: Point[]
  clear: number
  head: number
  lit: number
  power: number
  radius: number
  tube: number
}

const count = 3
const fullTurn = Math.PI * 2
const lightTurns = 1.2
const reach = 0.2
const ringRadius = 0.27
const tubeClearance = 0.02
const tubeRadius = 0.066
const turning = 0.0001

function centresAt(turn: number, size: number, [x, y]: Point): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = turn + (index / count) * fullTurn
    return [x + Math.cos(angle) * reach * size, y + Math.sin(angle) * reach * size]
  })
}

function offsetFrom({ centres, radius }: Rings, ring: number, x: number, y: number) {
  return Math.abs(Math.hypot(x - centres[ring][0], y - centres[ring][1]) - radius)
}

// The light goes round its ring once and leaves a fading trail.
function lightAt({ centres, head, power }: Rings, ring: number, x: number, y: number) {
  const angle = Math.atan2(y - centres[ring][1], x - centres[ring][0])
  const behind = (((head - angle) % fullTurn) + fullTurn) % fullTurn
  return power * Math.exp(-behind / 1.3)
}

// Each ring passes over the next one all the way round, so no two are linked and yet
// none can be pulled free of the other two.
function engrave(rings: Rings, y: number, { heights, lit, sample }: Line) {
  heights.fill(0)
  lit.fill(0)
  for (let k = 0; k < heights.length; k += 1) {
    const x = k * sample
    for (let ring = 0; ring < count; ring += 1) {
      const offset = offsetFrom(rings, ring, x, y)
      if (offset >= rings.tube) continue
      if (offsetFrom(rings, (ring + count - 1) % count, x, y) < rings.clear) continue
      heights[k] = Math.sqrt(rings.tube ** 2 - offset ** 2)
      if (ring === rings.lit) lit[k] = lightAt(rings, ring, x, y)
      break
    }
  }
}

function ringsAt(time: number, size: number, middle: Point): Rings {
  const share = (time / ringTurns.duration) % 1
  return {
    centres: centresAt(time * turning, size, middle),
    clear: (tubeRadius + tubeClearance) * size,
    head: share * lightTurns * fullTurn - Math.PI / 2,
    lit: itemAt(time, ringTurns),
    power: smooth(0, 0.14, share) * (1 - smooth(0.78, 1, share)),
    radius: ringRadius * size,
    tube: tubeRadius * size,
  }
}

// Three interlaced rings that light up one after another.
export const createRings: SurfaceFactory = ({ height, width }) => {
  const size = Math.min(width, height) * 0.9
  const middle: Point = [width / 2, height / 2]
  let rings = ringsAt(0, size, middle)

  return {
    fillLine: (y, line) => engrave(rings, y, line),
    prepare: (time) => {
      rings = ringsAt(time, size, middle)
    },
  }
}
