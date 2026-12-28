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

// Where the outline of a line is drawn.
type Pen = Pick<CanvasPath, 'lineTo' | 'moveTo'>

// An outline that is kept until it can be inked.
type Outline = Pen & {
  drawWith: (pen: Pen) => void
}

type LineBuffers = Line & {
  above: Float32Array
  bright: Float32Array
  half: Float32Array
  lights: Outline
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

const breakFrom = 1.2
const breakTo = 2.4
const lightZ = 0.62
const maxSpread = 1.7
const stagger = 0.6

export function smooth(from: number, to: number, value: number) {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

// Keeps an outline in memory that serves every frame. A `Path2D` would hold on to its own
// until the browser clears out garbage. That comes so late that a new one for every frame
// took up gigabytes, and the tab crashed.
function createOutline(): Outline {
  let points = new Float32Array(3 * 1024)
  let size = 0
  const keep = (x: number, y: number, starts: number) => {
    if (size === points.length) {
      const longer = new Float32Array(size * 2)
      longer.set(points)
      points = longer
    }
    points[size] = x
    points[size + 1] = y
    points[size + 2] = starts
    size += 3
  }

  return {
    drawWith: (pen) => {
      for (let at = 0; at < size; at += 3) {
        if (points[at + 2] === 1) pen.moveTo(points[at], points[at + 1])
        else pen.lineTo(points[at], points[at + 1])
      }
      size = 0
    },
    lineTo: (x, y) => keep(x, y, 0),
    moveTo: (x, y) => keep(x, y, 1),
  }
}

export function createBuffers(width: number, sample: number): LineBuffers {
  const count = Math.ceil(width / sample) + 2
  return {
    above: new Float32Array(count),
    bright: new Float32Array(count),
    half: new Float32Array(count),
    heights: new Float32Array(count),
    lights: createOutline(),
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
  pen: Pen,
  { middle, sample }: LineBuffers,
  half: Float32Array,
  from: number,
  to: number,
) {
  const counts = (k: number) => k === from || k === to || !isFlat(middle, half, k)
  pen.moveTo(from * sample, middle[from] - half[from])
  for (let k = from + 1; k <= to; k += 1) {
    if (counts(k)) pen.lineTo(k * sample, middle[k] - half[k])
  }
  for (let k = to; k >= from; k -= 1) {
    if (counts(k)) pen.lineTo(k * sample, middle[k] + half[k])
  }
}

// Draws the line as far as it has been cut.
function addLine(pen: Pen, buffers: LineBuffers, half: Float32Array, last: number) {
  let from = 0
  while (from <= last) {
    let to = from
    if (half[from] > 0) {
      while (to < last && half[to + 1] > 0) to += 1
      addStretch(pen, buffers, half, from, to)
    }
    from = to + 1
  }
}

// The lights of a line wait until all the plain lines are inked.
function drawLine(pen: Pen, subject: Subject, view: EngravingView, y: number, share: number) {
  const { buffers, surface } = subject
  const last = Math.round(buffers.middle.length * staged(view.cut, share)) - 1
  surface.fillLine(y, buffers)
  shapeLine(subject, view, y)
  addLine(pen, buffers, buffers.half, last)
  addLine(buffers.lights, buffers, buffers.bright, last)
  buffers.above.set(buffers.heights)
}

// Works out every line of the plate from top to bottom.
function engrave(pen: Pen, subject: Subject, view: EngravingView) {
  const { buffers, plate, surface } = subject
  const first = -Math.ceil(plate.overscan / view.gap) * view.gap
  const rows = Math.ceil((view.height + plate.overscan - first) / view.gap) + 1

  surface.prepare(view.time, view.touch)
  surface.fillLine(first - view.gap, buffers)
  buffers.above.set(buffers.heights)
  for (let row = 0; row < rows; row += 1) {
    drawLine(pen, subject, view, first + row * view.gap, row / rows)
  }
}

export function drawEngraving(
  context: CanvasRenderingContext2D,
  subject: Subject,
  view: EngravingView,
) {
  const { buffers, inks } = subject
  context.clearRect(0, 0, view.width, view.height)
  context.beginPath()
  engrave(context, subject, view)
  context.fillStyle = inks.plain
  context.fill()
  context.beginPath()
  buffers.lights.drawWith(context)
  context.fillStyle = inks.lit
  context.fill()
}
