import { smooth, type Line } from './engraving'
import { land, water } from './land'
import type { SurfaceFactory } from './surfaces'

// Points on the globe are unit vectors: `x` to the right, `y` to the north pole and `z`
// to the front of the globe as it is turned right now.
type Vector = readonly [x: number, y: number, z: number]

// A light under way over the ground. `ahead` is the way it goes and `side` points off
// it. `head` is how far it has got and `tail` how far its trail reaches back, as angles.
type Light = {
  ahead: Vector
  from: Vector
  head: number
  power: number
  side: Vector
  tail: number
}

// `since` is how long ago a light came in, as a share of its stay.
type Place = {
  at: Vector
  glow: number
  since: number
}

type Globe = {
  facing: number
  lights: Light[]
  places: Place[]
  radius: number
  x: number
  y: number
}

const degree = Math.PI / 180
const fullTurn = Math.PI * 2

// Longitude and latitude, from east to west. The lights go the same way, so they stay in
// front while the globe turns under them.
const sites: readonly (readonly [longitude: number, latitude: number])[] = [
  [175, -37],
  [151, -34],
  [140, 36],
  [121, 15],
  [107, -6],
  [78, 13],
  [37, -1],
  [30, 50],
  [18, -34],
  [3, 7],
  [-9, 39],
  [-47, -23],
  [-74, 5],
  [-87, 42],
  [-99, 19],
  [-123, 49],
]

const turnTime = 96000
const start = 0.6
const lead = 20
const travellers = 3
const spacing = 2 + 1 / travellers
const rest = 0.5
const trail = 0.6
const pathWidth = 0.03
const placeSize = 0.046
const ringReach = 0.2
const ringWidth = 0.022
const faintest = 0.6

export const tilt = 0.3
export const relief = 0.42
const sea = 0.3

const mapScale = 2
const mapColumns = 360 * mapScale
const mapRows = 180 * mapScale
let map: Float32Array | null = null

function trace(context: CanvasRenderingContext2D, outlines: readonly string[]) {
  context.beginPath()
  for (const outline of outlines) {
    outline.split(' ').forEach((point, index) => {
      const [longitude, latitude] = point.split(',').map(Number)
      const x = (longitude + 180) * mapScale
      const y = (90 - latitude) * mapScale
      if (index === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    })
  }
  context.fill()
}

// Prints a flat map once and keeps how much land there is at each of its points.
function printMap() {
  const canvas = document.createElement('canvas')
  canvas.width = mapColumns
  canvas.height = mapRows
  const context = canvas.getContext('2d')
  if (!context) return new Float32Array(mapColumns * mapRows)

  trace(context, land)
  context.globalCompositeOperation = 'destination-out'
  trace(context, water)
  const { data } = context.getImageData(0, 0, mapColumns, mapRows)
  return Float32Array.from({ length: mapColumns * mapRows }, (_, at) => data[at * 4 + 3] / 255)
}

function vectorAt(longitude: number, latitude: number): Vector {
  const girth = Math.cos(latitude)
  return [girth * Math.sin(longitude), Math.sin(latitude), girth * Math.cos(longitude)]
}

function dot(a: Vector, b: Vector) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

// A light rests at each place for a while and then goes on to the next one.
function lightAt(step: number, places: readonly Place[]): Light {
  const from = places[Math.floor(step) % places.length].at
  const to = places[(Math.floor(step) + 1) % places.length].at
  const normal = cross(from, to)
  const length = Math.hypot(...normal)
  const side: Vector = [normal[0] / length, normal[1] / length, normal[2] / length]
  const under = smooth(rest, 1, step % 1)
  return {
    ahead: cross(side, from),
    from,
    head: under * Math.atan2(length, dot(from, to)),
    power: smooth(rest, rest + 0.06, step % 1),
    side,
    tail: trail * Math.sin(Math.PI * under) + 0.04,
  }
}

// How long ago a light came in at a place, as a share of the time it stays there.
function sinceAt(step: number, index: number) {
  return ((((step - index) % sites.length) + sites.length) % sites.length) / rest
}

function globeAt(time: number, radius: number, x: number, y: number): Globe {
  const turn = start + time / turnTime
  const facing = (sites[0][0] + lead) * degree - turn * fullTurn
  const steps = Array.from({ length: travellers }, (_, index) => {
    return turn * sites.length + (index - 1) * spacing + sites.length
  })
  const places = sites.map(([longitude, latitude], index) => {
    const since = Math.min(...steps.map((step) => sinceAt(step, index)))
    return {
      at: vectorAt(longitude * degree - facing, latitude * degree),
      glow: 1 - (1 - faintest) * smooth(1, 2, since),
      since,
    }
  })
  return { facing, lights: steps.map((step) => lightAt(step, places)), places, radius, x, y }
}

// How brightly the ground is lit by a light that is passing or has just passed.
function trailAt({ ahead, from, head, power, side, tail }: Light, point: Vector) {
  const off = Math.abs(dot(point, side)) / pathWidth
  if (off >= 1) return 0
  const behind = head - Math.atan2(dot(point, ahead), dot(point, from))
  return behind < 0 || behind > tail ? 0 : power * (1 - behind / tail) * (1 - off * off)
}

// A place is a dot of light. When a light comes in, a ring spreads from it.
function placeAt({ at, glow, since }: Place, point: Vector) {
  const away = Math.acos(Math.min(dot(point, at), 1))
  if (away < placeSize) return glow * smooth(placeSize, placeSize * 0.6, away)
  if (since >= 1) return 0
  const ring = placeSize + ringReach * (1 - (1 - since) ** 2)
  return (1 - since) * Math.max(1 - Math.abs(away - ring) / ringWidth, 0)
}

// The part of the map that one parallel runs through, as a line of its own.
function parallelOf(chart: Float32Array, latitude: number) {
  const row = Math.min((90 - latitude / degree) * mapScale, mapRows - 1.001)
  const upper = Math.floor(row) * mapColumns
  const down = row - Math.floor(row)
  return (longitude: number) => {
    const column = ((((longitude / degree + 180) * mapScale) % mapColumns) + mapColumns) % mapColumns
    const left = Math.floor(column)
    const right = (left + 1) % mapColumns
    const across = column - left
    const mix = (from: number) => chart[from + left] * (1 - across) + chart[from + right] * across
    return mix(upper) * (1 - down) + mix(upper + mapColumns) * down
  }
}

// The places whose light can reach a parallel, on the side of the globe that shows.
function placesNear({ places }: Globe, north: number) {
  return places.filter(({ at, since }) => {
    const reach = since < 1 ? placeSize + ringReach + ringWidth : placeSize
    return at[2] > 0 && Math.abs(at[1] - north) < reach
  })
}

// Every line is one parallel of the globe, and swells where it crosses land.
function engrave(chart: Float32Array, globe: Globe, y: number, line: Line) {
  const { heights, lit, sample, tone } = line
  const north = (globe.y - y) / (globe.radius * Math.cos(tilt))
  heights.fill(0)
  lit.fill(0)
  if (Math.abs(north) >= 1) return

  const girth = Math.sqrt(1 - north * north)
  const landAt = parallelOf(chart, Math.asin(north))
  const near = placesNear(globe, north)
  for (let k = 0; k < heights.length; k += 1) {
    const x = (k * sample - globe.x) / globe.radius
    if (Math.abs(x) >= girth) continue
    const point: Vector = [x, north, Math.sqrt(girth * girth - x * x)]
    heights[k] = point[2] * globe.radius * relief
    tone[k] = sea + (1 - sea) * landAt(Math.asin(x / girth) + globe.facing)
    for (const light of globe.lights) lit[k] = Math.max(lit[k], trailAt(light, point))
    for (const place of near) lit[k] = Math.max(lit[k], placeAt(place, point))
  }
}

// A turning globe. Lights go from place to place on it, the way work goes round a team.
export const createGlobe: SurfaceFactory = ({ height, width }) => {
  const radius = Math.min(width, height) * 0.47
  const chart = (map ??= printMap())
  let globe = globeAt(0, radius, width / 2, height / 2)

  return {
    fillLine: (y, line) => engrave(chart, globe, y, line),
    prepare: (time) => {
      globe = globeAt(time, radius, width / 2, height / 2)
    },
  }
}
