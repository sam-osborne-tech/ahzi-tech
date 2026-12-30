import { blend, ringRadius, rings, strokeWidth, traces } from '../lib/logo'

// Where everything in the sculpture of the logo is. One unit is a hundred of the logo's,
// `y` is 0 at the feet of the logo and the middle of the bundle is the axis it turns on.
// This file knows nothing of three.js, so that the page can read it for free.
export type Spot = readonly [x: number, y: number, z: number]
export type Ring = { axis: Spot; at: Spot }

const unit = 0.01
const axis = 603
const ground = 600
const degree = Math.PI / 180

// How far each trace comes forward, at the same points as in the logo, from the ring down.
const depths: readonly (readonly number[])[] = [
  [0.4, 0.3, 0.14],
  [-0.38, -0.22, -0.08],
  [0.24, 0.17, 0.1, 0.05],
  [-0.46, -0.12],
  [0.36, 0.3, 0.22, 0.1],
]
// How far each ring is turned on its own stem.
const turns = [16, -14, 11, -17, -13]

export const tubeRadius = (strokeWidth / 2) * unit * 1.28
export const ringSize = ringRadius * unit

// Below the logo the feet draw together until they lie side by side on a round bundle.
export const bundleRadius = 0.234
const bundleStep = 36
const gather = { from: -0.02, to: -0.52 }
export const bottom = -2.4

export const collar = { height: 0.25, radius: 0.415 }
export const collarsAt = [-0.76, -1.23, -1.7] as const

// `at` runs from 0 at the ring to 1 at the bottom of the picture. The upper part is of a
// different length for each end, so the first collar has a fixed place on that scale.
export const picture = { bottom: -2.08, top: 2.47, width: 3.0333 }
const firstStation = 0.58
const stationOf = (y: number) => {
  const share = (collarsAt[0] - y) / (collarsAt[0] - picture.bottom)
  return Math.round((firstStation + (1 - firstStation) * share) * 1000) / 1000
}
export const stationAt: readonly [number, number, number] = [
  stationOf(collarsAt[0]),
  stationOf(collarsAt[1]),
  stationOf(collarsAt[2]),
]

export const tint = {
  foot: [(blend.foot[0] - axis) * unit, (ground - blend.foot[1]) * unit] as const,
  from: blend.from * unit,
  to: blend.to * unit,
}

const place = ([x, y]: readonly [number, number], z: number): Spot => [
  (x - axis) * unit,
  (ground - y) * unit,
  z,
]

export function bundlePlace(end: number): readonly [x: number, z: number] {
  const angle = (end - 2) * bundleStep * degree
  return [Math.sin(angle) * bundleRadius, Math.cos(angle) * bundleRadius]
}

// The corners of the path of each end, from its ring down to the bottom of the bundle.
export const corners: readonly (readonly Spot[])[] = traces.map((trace, end) => {
  const [x, z] = bundlePlace(end)
  const drawn = trace.map((point, index) => place(point, depths[end][index]))
  const foot = drawn[drawn.length - 1]
  return [...drawn.slice(0, -1), [foot[0], gather.from, foot[2]], [x, gather.to, z], [x, bottom, z]]
})

function normalize([x, y, z]: Spot): Spot {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

function cross(a: Spot, b: Spot): Spot {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

// A ring lies in one plane with its stem and faces the viewer, but for a small turn.
export const ringPlaces: readonly Ring[] = rings.map((ring, end) => {
  const joint = corners[end][0]
  const [x, y] = place(ring, 0)
  const next = corners[end][1]
  const lean = (joint[2] - next[2]) / Math.hypot(joint[0] - next[0], joint[1] - next[1])
  const at: Spot = [x, y, joint[2] + lean * ringSize]
  const stem = normalize([joint[0] - x, joint[1] - y, joint[2] - at[2]])
  const side = normalize(cross(stem, [0, 0, 1]))
  const face = cross(side, stem)
  const [c, s] = [Math.cos(turns[end] * degree), Math.sin(turns[end] * degree)]
  return { at, axis: normalize([0, 1, 2].map((k) => face[k] * c + side[k] * s) as unknown as Spot) }
})
