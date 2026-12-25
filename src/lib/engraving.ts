// Draws a surface the way an engraver does: parallel lines that bend with the
// form and swell or thin with the light that falls on it.

// One line of the plate: how high the surface is at every sample, how much of the line is
// printed over in the second ink, and how dark the surface itself is, from 0 to 1.
export type Line = {
  heights: Float32Array
  lit: Float32Array
  sample: number
  tone: Float32Array
}

// Where the pointer is on the plate, and how much of its push is felt, from 0 to 1.
export type Touch = {
  force: number
  x: number
  y: number
}

// `presenceAt` is how strongly a whole line is cut, from 0 to 1. `blend` is the height at
// which the ink of the free ends starts to turn into the main ink, and where it is done.
export type Surface = {
  blend?: readonly [from: number, to: number]
  fillLine: (y: number, line: Line) => void
  prepare: (time: number, touch: Touch) => void
  presenceAt?: (y: number) => number
}

type AtPoint = (x: number, y: number) => number

// How strongly a line is cut at a point, from 0 (not at all) to 1.
export type Taper = AtPoint

// `shade` is the least and the most ink a line lays down, as a share of the space
// between it and the line above, and `ground` is its share where the plate is flat.
// `overscan` is how far lines start off the plate, so that bent lines still reach
// its edges, and `signal` is the least width of a line that is fully lit.
export type Plate = {
  contrast: number
  edge: number
  ground: number
  hairline: number
  lift: number
  overscan: number
  sample: number
  shade: readonly [least: number, most: number]
  signal: number
}

type LineBuffers = Line & {
  above: Float32Array
  bright: Float32Array
  half: Float32Array
  middle: Float32Array
}

export type Inks = {
  lit: string
  plain: CanvasGradient | string
}

export type Subject = {
  buffers: LineBuffers
  inks: Inks
  plate: Plate
  surface: Surface
  taper: Taper
}

// `finest` is the width below which a line would print as dashes.
export type EngravingView = {
  cut: number
  finest: number
  gap: number
  height: number
  lightX: number
  lightY: number
  time: number
  touch: Touch
  width: number
}

type Paths = {
  lit: Path2D
  plain: Path2D
}

const breakFrom = 1.2
const breakTo = 2.4
const lightZ = 0.62
const maxSpread = 1.7
const stagger = 0.6

export function smooth(from: number, to: number, value: number) {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

export function createBuffers(width: number, sample: number): LineBuffers {
  const count = Math.ceil(width / sample) + 2
  return {
    above: new Float32Array(count),
    bright: new Float32Array(count),
    half: new Float32Array(count),
    heights: new Float32Array(count),
    lit: new Float32Array(count),
    middle: new Float32Array(count),
    sample,
    tone: new Float32Array(count).fill(1),
  }
}

// Fills a line point by point, for a surface that is simplest to describe that way.
export function byPoint(heightAt: AtPoint, litAt: AtPoint = () => 0): Surface['fillLine'] {
  return (y, { heights, lit, sample }) => {
    for (let k = 0; k < heights.length; k += 1) {
      heights[k] = heightAt(k * sample, y)
      lit[k] = litAt(k * sample, y)
    }
  }
}

// Lines further down the plate start later, so a change sweeps from top to bottom.
function staged(progress: number, share: number) {
  return smooth(0, 1, progress * (1 + stagger) - share * stagger)
}

// How far a line bends over a point of this height. It leaves the edge of a form
// gently, so neighbouring lines stay apart.
function bend(height: number, { edge, lift }: Plate) {
  return edge === 0 ? height * lift : (height * height * lift) / (height + edge)
}

function brightness(slopeX: number, slopeY: number, { lightX, lightY }: EngravingView) {
  const facing = lightZ - slopeX * lightX - slopeY * lightY
  const length = Math.sqrt(
    (slopeX * slopeX + slopeY * slopeY + 1) * (lightX * lightX + lightY * lightY + lightZ * lightZ),
  )
  return Math.min(Math.max(facing / length, 0), 1)
}

// How much of the space between two lines is inked under this much light.
function inkShare(bright: number, { contrast, shade }: Plate) {
  const [least, most] = shade
  return least + (most - least) * bright ** contrast
}

// A line breaks at the edge of a form instead of jumping across it.
function unbroken(leap: number, { sample }: Plate) {
  return 1 - smooth(sample * breakFrom, sample * breakTo, leap)
}

// How wide a line is cut at one sample, given the space it has there. Lines crowd
// together without ever filling in.
function cutWidth({ buffers, plate }: Subject, view: EngravingView, k: number, space: number) {
  const { above, heights, tone } = buffers
  const height = heights[k]
  const ahead = heights[Math.min(k + 1, heights.length - 1)]
  const behind = heights[Math.max(k - 1, 0)]
  const slopeX = (ahead - behind) / (2 * plate.sample)
  const slopeY = (height - above[k]) / view.gap
  const leap = Math.max(Math.abs(ahead - height), Math.abs(height - behind))
  const bright = brightness(slopeX, slopeY, view)
  const share = height === 0 ? plate.ground : inkShare(bright, plate) * tone[k]
  return Math.max(share * space, plate.hairline) * unbroken(leap, plate)
}

// How wide a line prints at one sample. It thins out beside words, and a signal on it
// keeps it wide.
function printWidth(subject: Subject, view: EngravingView, k: number, space: number) {
  const { buffers, plate, taper } = subject
  const { lit, middle, sample } = buffers
  const width = space > 0 ? cutWidth(subject, view, k, space) : 0
  return Math.max(width * taper(k * sample, middle[k]), lit[k] * plate.signal)
}

// Finds where one line runs and how wide it is at every sample. A line ends where it
// gets too fine to print, and an empty plate has no lines at all.
function shapeLine(subject: Subject, view: EngravingView, y: number) {
  const { buffers, plate, surface } = subject
  const { above, bright, half, heights, lit, middle } = buffers
  const presence = surface.presenceAt?.(y) ?? 1
  half.fill(0)
  bright.fill(0)
  for (let k = 0; k < heights.length; k += 1) {
    if (heights[k] === 0 && plate.ground === 0) continue

    const rise = bend(heights[k], plate)
    const space = Math.min(view.gap + bend(above[k], plate) - rise, view.gap * maxSpread)
    middle[k] = y - rise
    const weight = printWidth(subject, view, k, space) * presence
    if (weight < view.finest) continue

    half[k] = weight / 2
    bright[k] = half[k] * lit[k]
  }
}

// Where a line runs flat, its inner samples add nothing to the outline.
function isFlat(middle: Float32Array, half: Float32Array, k: number) {
  return (
    middle[k] === middle[k - 1] &&
    middle[k] === middle[k + 1] &&
    half[k] === half[k - 1] &&
    half[k] === half[k + 1]
  )
}

// One unbroken stretch of a line, along its upper side and back along its lower side.
// It is left open, since filling closes it, and closing thousands of them is slow.
function addStretch(
  path: Path2D,
  { middle, sample }: LineBuffers,
  half: Float32Array,
  from: number,
  to: number,
) {
  const counts = (k: number) => k === from || k === to || !isFlat(middle, half, k)
  path.moveTo(from * sample, middle[from] - half[from])
  for (let k = from + 1; k <= to; k += 1) {
    if (counts(k)) path.lineTo(k * sample, middle[k] - half[k])
  }
  for (let k = to; k >= from; k -= 1) {
    if (counts(k)) path.lineTo(k * sample, middle[k] + half[k])
  }
}

// Draws the line as far as it has been cut.
function addLine(path: Path2D, buffers: LineBuffers, half: Float32Array, last: number) {
  let from = 0
  while (from <= last) {
    let to = from
    if (half[from] > 0) {
      while (to < last && half[to + 1] > 0) to += 1
      addStretch(path, buffers, half, from, to)
    }
    from = to + 1
  }
}

function drawLine(paths: Paths, subject: Subject, view: EngravingView, y: number, share: number) {
  const { buffers, surface } = subject
  const last = Math.round(buffers.middle.length * staged(view.cut, share)) - 1
  surface.fillLine(y, buffers)
  shapeLine(subject, view, y)
  addLine(paths.plain, buffers, buffers.half, last)
  addLine(paths.lit, buffers, buffers.bright, last)
  buffers.above.set(buffers.heights)
}

// Works out every line of the plate from top to bottom.
function engrave(subject: Subject, view: EngravingView): Paths {
  const { buffers, plate, surface } = subject
  const first = -Math.ceil(plate.overscan / view.gap) * view.gap
  const rows = Math.ceil((view.height + plate.overscan - first) / view.gap) + 1
  const paths: Paths = { lit: new Path2D(), plain: new Path2D() }

  surface.prepare(view.time, view.touch)
  surface.fillLine(first - view.gap, buffers)
  buffers.above.set(buffers.heights)
  for (let row = 0; row < rows; row += 1) {
    drawLine(paths, subject, view, first + row * view.gap, row / rows)
  }
  return paths
}

export function drawEngraving(
  context: CanvasRenderingContext2D,
  subject: Subject,
  view: EngravingView,
) {
  const { inks } = subject
  const paths = engrave(subject, view)
  context.clearRect(0, 0, view.width, view.height)
  context.fillStyle = inks.plain
  context.fill(paths.plain)
  context.fillStyle = inks.lit
  context.fill(paths.lit)
}
