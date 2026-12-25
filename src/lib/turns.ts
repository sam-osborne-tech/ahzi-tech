// The drawing of a practice takes turns with the list beside it: while the drawing is
// on one item, that item is lit. `lag` is how many turns a signal is under way before
// it lands.
type Turns = {
  count: number
  duration: number
  lag: number
}

export const cloudTurns: Turns = { count: 6, duration: 2300, lag: 1 }
export const ringTurns: Turns = { count: 3, duration: 2800, lag: 0 }

const noItem = -1

export function itemAt(time: number, { count, duration, lag }: Turns) {
  const turn = Math.floor(time / duration) - lag
  return turn < 0 ? noItem : turn % count
}
