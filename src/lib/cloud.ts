import { byPoint, smooth } from './engraving'
import type { SurfaceFactory } from './surfaces'
import { cloudTurns } from './turns'

type Puff = readonly [x: number, y: number, radius: number]

// A message on its way along one line of the sky. `head` is how far it has got, and
// `way` is 1 to the right and -1 to the left.
type Signal = {
  head: number
  way: number
  y: number
}

const base = 0.31
const baseSoftness = 0.1
const crossing = 2
const landing = 0.045
const lines = [0.4, 0.6, 0.31, 0.52, 0.46, 0.67, 0.36, 0.56]
const puffs: readonly Puff[] = [
  [-0.62, 0.17, 0.2],
  [-0.4, 0.02, 0.28],
  [-0.06, -0.14, 0.38],
  [0.3, -0.02, 0.31],
  [0.58, 0.12, 0.23],
  [0.1, 0.12, 0.3],
  [-0.22, 0.14, 0.26],
]
const signalRows = 5
const signalSlant = 11
const tail = 0.42

// How far the cloud has swelled from the signals that have just reached it.
function swellAt(time: number) {
  const turn = time / cloudTurns.duration
  const since = turn % 1
  return turn < cloudTurns.lag ? 0 : landing * smooth(0, 0.08, since) * Math.exp(-4 * since)
}

function breathe(time: number): Puff[] {
  const swell = swellAt(time)
  return puffs.map(([x, y, radius], index) => [
    x + 0.02 * Math.sin(time * 0.00031 + index * 2.3),
    y + 0.012 * Math.sin(time * 0.00037 + index * 1.1),
    radius * (1 + swell + 0.045 * Math.sin(time * 0.00055 + index * 1.7)),
  ])
}

function highestPuff(cloud: readonly Puff[], x: number, y: number) {
  let highest = 0
  for (const [px, py, radius] of cloud) {
    const inside = radius * radius - (x - px) * (x - px) - (y - py) * (y - py)
    if (inside > highest) highest = inside
  }
  return Math.sqrt(highest)
}

// Two signals set out every turn, one from each side, and take two turns to cross. They
// pass each other in the middle of the cloud, which is when their item lights up.
function signalsAt(time: number, height: number): Signal[] {
  const turn = time / cloudTurns.duration
  return Array.from({ length: crossing }, (_, back) => Math.floor(turn) - back)
    .filter((sent) => sent >= 0)
    .flatMap((sent) =>
      [1, -1].map((way, side) => ({
        head: (turn - sent) / crossing,
        way,
        y: lines[(sent * 2 + side) % lines.length] * height,
      })),
    )
}

// The light of a signal is a small arrowhead of lines with a long tail.
function lightOf({ head, way, y: line }: Signal, x: number, y: number, gap: number, width: number) {
  const row = Math.abs(y - line) / gap
  if (row >= signalRows) return 0
  const travelled = way > 0 ? x : width - x
  const behind = head * width * (1 + tail) - tail * 0.5 * width - row * signalSlant - travelled
  return behind < 0 ? 0 : Math.exp((-3 * behind) / (tail * width)) * (1 - row / signalRows)
}

// A cumulus built from round puffs on a flat base, set against a ruled sky.
function cloudHeight(cloud: readonly Puff[], x: number, y: number) {
  return y > base ? 0 : highestPuff(cloud, x, y) * smooth(base, base - baseSoftness, y)
}

// The lines of the sky carry signals into the cloud and out again.
export const createCloud: SurfaceFactory = ({ gap, height, width }) => {
  const size = Math.min(width * 0.53, height * 0.98)
  let cloud = breathe(0)
  let signals = signalsAt(0, height)

  return {
    fillLine: byPoint(
      (x, y) => size * cloudHeight(cloud, (x - width / 2) / size, (y - height * 0.52) / size),
      (x, y) =>
        signals.reduce((light, signal) => Math.max(light, lightOf(signal, x, y, gap, width)), 0),
    ),
    prepare: (time) => {
      cloud = breathe(time)
      signals = signalsAt(time, height)
    },
  }
}
