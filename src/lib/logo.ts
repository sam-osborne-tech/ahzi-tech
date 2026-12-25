// The shape of the company logo. The name and four of the five ends are fitted to the
// pixels of the owner's original 1200 pixel file, in the original's coordinates, so the
// two can be laid over each other. The lowest end, on the left, is the fifth. It bends
// at the height and the angle of the end on the far right.
export type Point = readonly [x: number, y: number]

export const viewBox = '470 366 254 355'
// The lines are a little bolder than in the original, so they hold up in the header.
export const strokeWidth = 11
export const ringRadius = 15.5
export const rings: readonly Point[] = [
  [515.3, 505.9],
  [524.6, 451.2],
  [578.2, 386.7],
  [624.3, 438],
  [676, 457.8],
]

// One trace for each ring, from the ring down.
export const traces: readonly (readonly Point[])[] = [
  [[526.4, 517], [560.3, 550.9], [560.3, 594.5]],
  [[535.4, 462.6], [581.6, 519.1], [581.6, 594.5]],
  [[577.2, 402.5], [577.2, 475.3], [602.3, 507.7], [602.3, 594.4]],
  [[624.3, 453.7], [624.3, 594.5]],
  [[675.7, 473.5], [675.7, 520.5], [645.4, 550.9], [645.4, 594.4]],
]

// The traces change colour on their way up. They keep the first colour as far as `from`,
// counted from the middle of their feet, and have the second one at `to`.
export const blend: { foot: Point; from: number; to: number } = {
  foot: [603, 594],
  from: 72,
  to: 124,
}
