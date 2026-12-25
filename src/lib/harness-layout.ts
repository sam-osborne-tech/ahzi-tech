import type { Box } from './clearing'
import { ringRadius, rings, traces, type Point } from './logo'
import type { Site } from './surfaces'

// The logo laid out as a harness. Each trace is a cable, given by its place on every
// line of the plate, and `heads` is where the cables leave their rings.
export type HarnessLayout = {
  collars: readonly number[]
  free: readonly [top: number, bottom: number]
  heads: readonly Point[]
  left: number
  right: number
  ring: number
  rings: readonly Point[]
  tube: number
  ways: readonly Float32Array[]
}

type Placing = {
  left: number
  scale: number
  top: number
}

const bendReach = 9
const bendSteps = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]
const inset = 6
const mark = { bottom: 551, left: 493, right: 698.5, top: 364 }
const markClearance = 30
const markTop = 20
const stationGap = 34
const tubeRadius = 6

const bundleRight = Math.max(...traces.map((trace) => trace[trace.length - 1][0])) + tubeRadius

// The mark fills the space above the first station and to the left of its words.
function placeMark(bounds: Box, [first]: readonly Box[]): Placing {
  const right = first ? first.left - stationGap : (bounds.left + bounds.right) / 2
  const bottom = first ? first.top - markClearance : bounds.bottom
  const top = bounds.top + markTop
  const scale = Math.min(
    (bottom - top) / (mark.bottom - mark.top),
    (right - bounds.left - inset) / (bundleRight - mark.left),
    (bounds.right - right - inset) / (mark.right - bundleRight),
  )
  return { left: right - bundleRight * scale, scale, top: top - mark.top * scale }
}

// Where a trace is at one height. It goes straight on past both ends.
function traceAt(trace: readonly Point[], y: number) {
  const next = trace.findIndex(([, below]) => below >= y)
  if (next <= 0) return trace[next === 0 ? 0 : trace.length - 1][0]

  const [[fromX, fromY], [toX, toY]] = [trace[next - 1], trace[next]]
  return fromX + ((toX - fromX) * (y - fromY)) / (toY - fromY)
}

// A cable cannot turn a sharp corner, so its bends are rounded.
function cableAt(trace: readonly Point[], y: number, reach: number) {
  const places = bendSteps.map((step) => traceAt(trace, y + step * reach))
  return places.reduce((sum, x) => sum + x, 0) / places.length
}

// The place of a cable on every line of the plate, with one line to spare at the top.
function wayOf(trace: readonly Point[], { gap, height }: Site, reach: number) {
  const rows = Math.ceil(height / gap) + 3
  return Float32Array.from({ length: rows }, (_, row) => cableAt(trace, (row - 1) * gap, reach))
}

export function layOutHarness(site: Site): HarnessLayout {
  const { bounds, stations } = site
  const { left, scale, top } = placeMark(bounds, stations)
  const place = ([x, y]: Point): Point => [left + x * scale, top + y * scale]
  const placed = traces.map((trace) => trace.map(place))
  const ends = placed.map((trace) => trace[trace.length - 1][0])
  const collars = stations.map(({ bottom, top: from }) => (from + bottom) / 2)

  return {
    collars,
    free: [bounds.top + markTop, collars[0] ?? bounds.bottom],
    heads: placed.map(([head]) => head),
    left: Math.min(...ends),
    right: Math.max(...ends),
    ring: ringRadius * scale,
    rings: rings.map(place),
    tube: tubeRadius * scale,
    ways: placed.map((trace) => wayOf(trace, site, bendReach * scale)),
  }
}
