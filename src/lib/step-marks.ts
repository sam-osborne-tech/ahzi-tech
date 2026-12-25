// Lays out one small mark for every numbered step, running on like lines of
// writing, with a taller mark where each document begins.
export type MarkLayout = {
  documents: Uint16Array
  height: number
  markHeight: number
  rowHeight: number
  xs: Float32Array
  ys: Float32Array
}

export type MarkInk = {
  active: string
  mark: string
}

// A stretch of marks, from the first one up to but not including the last.
type MarkRange = {
  from: number
  to: number
}

const compactWidth = 700
const compactScale = { gap: 5, pitch: 2.6, rowHeight: 11 }
const fullScale = { gap: 9, pitch: 4.4, rowHeight: 18 }
const markShare = 0.62
const markWidth = 1.25
const lightLength = 260

export function layoutMarks(counts: readonly number[], width: number): MarkLayout {
  const { gap, pitch, rowHeight } = width < compactWidth ? compactScale : fullScale
  const layout = createLayout(counts, rowHeight)
  const { documents, xs, ys } = layout
  let x = 0
  let y = 0

  for (let index = 0; index < xs.length; index += 1, x += pitch) {
    if (index > 0 && documents[index] !== documents[index - 1]) x += gap
    if (x > width - pitch) {
      x = 0
      y += rowHeight
    }
    xs[index] = x
    ys[index] = y
  }
  layout.height = y + rowHeight
  return layout
}

function createLayout(counts: readonly number[], rowHeight: number): MarkLayout {
  const documents = Uint16Array.from(
    counts.flatMap((count, document) => Array<number>(count).fill(document)),
  )
  const total = documents.length
  return {
    documents,
    height: 0,
    markHeight: rowHeight * markShare,
    rowHeight,
    xs: new Float32Array(total),
    ys: new Float32Array(total),
  }
}

export function drawMarks(
  context: CanvasRenderingContext2D,
  layout: MarkLayout,
  { from, to }: MarkRange,
  active: number,
  ink: MarkInk,
) {
  const { documents, markHeight, rowHeight, xs, ys } = layout

  for (let index = from; index < to; index += 1) {
    const tall = documents[index] !== documents[index - 1]
    const height = tall ? rowHeight - 1 : markHeight
    context.fillStyle = documents[index] === active || tall ? ink.active : ink.mark
    context.fillRect(xs[index], ys[index] + rowHeight - height, markWidth, height)
  }
}

// The light that reads along the lines. It is brightest at `head` and fades behind it.
export function drawLight(
  context: CanvasRenderingContext2D,
  { rowHeight, xs, ys }: MarkLayout,
  head: number,
  to: number,
  ink: MarkInk,
) {
  context.fillStyle = ink.active
  for (let index = Math.max(head - lightLength, 0); index < Math.min(head, to); index += 1) {
    context.globalAlpha = 1 - (head - index) / lightLength
    context.fillRect(xs[index], ys[index] + 1, markWidth, rowHeight - 1)
  }
  context.globalAlpha = 1
}

// All the marks on the lines that the light is on.
export function litRange({ ys }: MarkLayout, head: number): MarkRange {
  const last = ys.length - 1
  let from = Math.min(Math.max(head - lightLength, 0), last)
  let to = Math.min(head, last)
  while (from > 0 && ys[from - 1] === ys[from]) from -= 1
  while (to < last && ys[to + 1] === ys[to]) to += 1
  return { from, to: to + 1 }
}

// The document under a point, or -1 between marks.
export function documentAt({ documents, rowHeight, xs, ys }: MarkLayout, x: number, y: number) {
  const row = Math.floor(y / rowHeight) * rowHeight
  let found = -1
  for (let index = 0; index < xs.length && ys[index] <= row; index += 1) {
    if (ys[index] === row && xs[index] <= x) found = documents[index]
  }
  return found
}
