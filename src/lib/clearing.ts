import { smooth, type Taper } from './engraving'

export type Box = {
  bottom: number
  left: number
  right: number
  top: number
}

const cell = 8
const margin = 12
const softness = 105

function distanceTo({ bottom, left, right, top }: Box, x: number, y: number) {
  return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom))
}

// Lines thin out and stop around every box, the way an engraver leaves room for
// lettering. The result is worked out once, on a grid, and only looked up while
// the plate is drawn.
export function createClearing(width: number, height: number, boxes: readonly Box[]): Taper {
  if (boxes.length === 0) return () => 1

  const columns = Math.ceil(width / cell) + 1
  const rows = Math.ceil(height / cell) + 1
  const grid = new Float32Array(columns * rows)
  for (let index = 0; index < grid.length; index += 1) {
    const x = (index % columns) * cell
    const y = Math.floor(index / columns) * cell
    const nearest = Math.min(...boxes.map((box) => distanceTo(box, x, y)))
    grid[index] = smooth(margin, softness, nearest)
  }

  return (x, y) => {
    const column = Math.min(Math.round(x / cell), columns - 1)
    const row = Math.min(Math.max(Math.round(y / cell), 0), rows - 1)
    return grid[row * columns + column]
  }
}
