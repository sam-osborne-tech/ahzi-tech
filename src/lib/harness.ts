import { smooth, type Line, type Surface, type Touch } from './engraving'
import { layOutHarness, type HarnessLayout } from './harness-layout'
import { closedAt, gatheredAt, runAt, type Run } from './run'
import type { SurfaceFactory } from './surfaces'

// A cable that has been pushed aside swings back like a string.
type Swing = {
  speed: number
  way: number
}

type Pose = {
  closed: readonly number[]
  run: Run
  slants: readonly Float32Array[]
  sparks: readonly number[]
  swings: readonly Swing[]
  time: number
  touch: Touch
  work: number
  xs: readonly Float32Array[]
}

type Harness = {
  foot: number
  gap: number
  layout: HarnessLayout
  pose: Pose
}

type Tube = {
  light: number
  radius: number
}

// The samples of a line between two places.
type Reach = {
  from: number
  to: number
}

const approach = 4
const clearance = 2.5
const collarReach = 90
const collarSpread = 1.7
const damping = 5
const fade = 150
const holdReach = 34
const longestStep = 0.034
const looseness = 5.5
const pluckReach = 110
const plucked = 1.5
const sparkDuration = 3100
const sparkLight = 0.75
const sparkPause = 1300
const stiffness = 130
const swayWidth = 0.55
const swell = 0.6
const towardWords = 0.55

const bell = (distance: number, width: number) => Math.exp(-((distance / width) ** 2))

function samplesBetween({ heights, sample }: Line, left: number, right: number): Reach {
  return {
    from: Math.max(Math.ceil(left / sample), 0),
    to: Math.min(Math.floor(right / sample), heights.length - 1),
  }
}

// The share of a cable that still hangs loose at a height. It is tight at every collar
// that has closed.
function slack({ layout, pose }: Harness, y: number) {
  return layout.collars.reduce(
    (loose, collar, index) => loose * (1 - pose.closed[index] * bell(y - collar, collarReach)),
    1 - gatheredAt(pose.time),
  )
}

function straying({ layout, pose: { time } }: Harness, cable: number, y: number, loose: number) {
  const long = Math.sin(y * 0.011 + cable * 2.1 + time * 0.0013)
  const short = Math.sin(y * 0.026 + cable * 1.3 - time * 0.0019)
  const way = long + 0.45 * short
  return loose * layout.tube * looseness * (way > 0 ? way * towardWords : way)
}

// The rings are the free ends. They keep swaying after the cables have been gathered.
function swaying({ layout, pose: { time } }: Harness, cable: number, y: number) {
  const [top, bottom] = layout.free
  const freedom = Math.max((bottom - y) / (bottom - top), 0) ** 1.6
  return freedom * layout.tube * swayWidth * Math.sin(time * 0.00085 + cable * 1.7 + y * 0.003)
}

function swinging({ layout, pose: { swings, touch } }: Harness, cable: number, y: number) {
  const { way } = swings[cable]
  if (Math.abs(way) < 0.05) return 0
  const held = layout.collars.reduce((free, collar) => free * (1 - bell(y - collar, holdReach)), 1)
  return way * bell(y - touch.y, pluckReach) * held
}

function rowOf({ gap, layout }: Harness, y: number) {
  return Math.min(Math.max(Math.round(y / gap) + 1, 0), layout.ways[0].length - 1)
}

// Pulls every cable to where it is at this moment, line by line.
function pullCables(harness: Harness) {
  const { gap, layout, pose } = harness
  layout.ways.forEach((way, cable) => {
    const xs = pose.xs[cable]
    const slants = pose.slants[cable]
    for (let row = 0; row < way.length; row += 1) {
      const y = (row - 1) * gap
      const loose = slack(harness, y)
      const stray = loose < 0.001 ? 0 : straying(harness, cable, y, loose)
      xs[row] = way[row] + stray + swaying(harness, cable, y) + swinging(harness, cable, y)
      if (row > 0) slants[row] = 1 / Math.hypot(1, (xs[row] - xs[row - 1]) / gap)
    }
  })
}

// Each cable gives way to the pointer, and swings through when the pointer crosses it.
function swingCables(harness: Harness, step: number) {
  const { layout: { tube }, pose: { swings, touch, xs } } = harness
  const row = rowOf(harness, touch.y)
  swings.forEach((swing, cable) => {
    const distance = xs[cable][row] - swing.way - touch.x
    const target = touch.force * tube * plucked * bell(distance, tube * 5) * Math.sign(distance)
    swing.speed += ((target - swing.way) * stiffness - swing.speed * damping) * step
    swing.way += swing.speed * step
  })
}

// How far down its cable the work is, counted from where the cable leaves its ring. It
// comes in on the far side of the ring.
function workOf({ foot, layout: { collars, heads, ring, tube }, pose: { run } }: Harness) {
  const [, head] = heads[run.example]
  const start = -Math.PI * ring - tube * approach
  const stops = [start, ...collars.map((collar) => collar - head), foot + fade - head]
  return stops[run.leg] + (stops[run.leg + 1] - stops[run.leg]) * run.share
}

// The other cables are never idle: a smaller light runs down each of them.
function sparkOf({ foot, layout: { heads, ring }, pose: { time } }: Harness, cable: number) {
  const share = ((time + cable * 1170) % (sparkDuration + sparkPause)) / sparkDuration
  return -Math.PI * ring + (foot + fade - heads[cable][1] + Math.PI * ring) * share
}

// Light runs a little ahead of the work and trails far behind it.
function glow(ahead: number, reach: number) {
  return ahead > 0 ? bell(ahead, reach * 1.3) : Math.exp(ahead / (reach * 6))
}

// The cable at one place of its way: how thick it is there, and how brightly lit.
function tubeAt({ layout: { tube }, pose }: Harness, cable: number, place: number): Tube {
  const ripple = 1 + 0.04 * Math.sin(place * 0.05 - pose.time * 0.0024 + cable * 1.9)
  if (cable !== pose.run.example) {
    const light = sparkLight * glow(place - pose.sparks[cable], tube * 0.7)
    return { light, radius: tube * ripple }
  }
  const load = swell * bell(place - pose.work, tube * 1.9)
  return { light: glow(place - pose.work, tube), radius: tube * (ripple + load) }
}

// Raises a round form on a line. It leaves a little room beside it, so that a cable
// behind it does not touch it, unless it joins what is already there.
function raise({ heights, lit }: Line, k: number, offset: number, tube: Tube, joins = false) {
  const { light, radius } = tube
  if (offset >= radius + clearance) return
  const height = offset < radius ? Math.sqrt(radius * radius - offset * offset) : 0
  if (joins && height <= heights[k]) return
  heights[k] = height
  lit[k] = height > 0 ? light : 0
}

function drawRing(harness: Harness, cable: number, y: number, line: Line) {
  const { layout: { heads, ring, rings, tube, ways }, pose } = harness
  const [headX, headY] = heads[cable]
  const [restX, middleY] = rings[cable]
  const down = y - middleY
  const reach = ring + tube * 2
  if (Math.abs(down) > reach) return

  const row = rowOf(harness, headY)
  const middleX = restX + pose.xs[cable][row] - ways[cable][row]
  const exit = Math.atan2(headY - middleY, headX - restX)
  const { from, to } = samplesBetween(line, middleX - reach, middleX + reach)
  for (let k = from; k <= to; k += 1) {
    const across = k * line.sample - middleX
    const turn = Math.atan2(down, across) - exit
    const place = -Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * ring
    raise(line, k, Math.abs(Math.hypot(across, down) - ring), tubeAt(harness, cable, place))
  }
}

function drawCable(harness: Harness, cable: number, y: number, line: Line, joins = false) {
  const { layout: { heads }, pose } = harness
  const place = y - heads[cable][1]
  if (place < 0) return

  const row = rowOf(harness, y)
  const x = pose.xs[cable][row]
  const slant = pose.slants[cable][row]
  const tube = tubeAt(harness, cable, place)
  const reach = (tube.radius + clearance) / slant
  const { from, to } = samplesBetween(line, x - reach, x + reach)
  for (let k = from; k <= to; k += 1) {
    raise(line, k, Math.abs(k * line.sample - x) * slant, tube, joins)
  }
}

// A collar comes out of its label and closes over the cables from right to left.
function drawCollar({ layout, pose }: Harness, index: number, y: number, line: Line) {
  const { collars, heads, left, right, tube } = layout
  const thickness = tube * 0.62 + 5
  const down = y - collars[index]
  if (pose.closed[index] === 0 || Math.abs(down) >= thickness) return

  const light = 0.95 * bell(y - heads[pose.run.example][1] - pose.work, tube * 4)
  const end = right + tube * collarSpread
  const start = end - (right - left + 2 * tube * collarSpread) * pose.closed[index]
  const { from, to } = samplesBetween(line, start, end)
  for (let k = from; k <= to; k += 1) {
    const x = k * line.sample
    const beyond = Math.max(start + thickness - x, x - end + thickness, 0)
    const squared = thickness * thickness - beyond * beyond - down * down
    if (squared <= 0) continue
    line.heights[k] = tube * 0.9 + Math.sqrt(squared)
    line.lit[k] = light
  }
}

// The cables at the back are drawn first, and a collar goes over all of them.
function drawHarness(harness: Harness, y: number, line: Line) {
  const { collars, ways } = harness.layout
  line.heights.fill(0)
  line.lit.fill(0)
  for (let cable = ways.length - 1; cable >= 0; cable -= 1) {
    drawCable(harness, cable, y, line)
    drawRing(harness, cable, y, line)
    drawCable(harness, cable, y, line, true)
  }
  collars.forEach((_, index) => drawCollar(harness, index, y, line))
}

function strikePose(harness: Harness, time: number, touch: Touch) {
  const { layout, pose } = harness
  const step = Math.min((time - pose.time) / 1000, longestStep)
  Object.assign(pose, { closed: closedAt(time), run: runAt(time), time, touch })
  pose.work = workOf(harness)
  pose.sparks = layout.ways.map((_, cable) => sparkOf(harness, cable))
  swingCables(harness, step)
  pullCables(harness)
}

function firstPose({ ways }: HarnessLayout): Pose {
  return {
    closed: closedAt(0),
    run: runAt(0),
    slants: ways.map((way) => new Float32Array(way.length).fill(1)),
    sparks: ways.map(() => 0),
    swings: ways.map(() => ({ speed: 0, way: 0 })),
    time: 0,
    touch: { force: 0, x: 0, y: 0 },
    work: 0,
    xs: ways.map((way) => way.slice()),
  }
}

export const createHarness: SurfaceFactory = ({ gap, height, ...site }): Surface => {
  const layout = layOutHarness({ gap, height, ...site })
  const harness: Harness = { foot: height, gap, layout, pose: firstPose(layout) }
  const ends = Math.max(...layout.rings.map(([, y]) => y))
  return {
    blend: [ends, layout.free[1]],
    fillLine: (y, line) => drawHarness(harness, y, line),
    prepare: (time, touch) => strikePose(harness, time, touch),
    presenceAt: (y) => 1 - smooth(height - fade, height - 8, y),
  }
}
