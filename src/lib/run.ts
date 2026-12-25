import { smooth } from './engraving'
import { traces } from './logo'

// The timetable of the first screen, in milliseconds. The cables are gathered first.
// Then one example after another runs down its cable, and between two legs of the way
// a collar holds it.
export type Run = {
  example: number
  labels: number
  leg: number
  lines: number
  share: number
}

export const labelCount = 3
export const linesPerExample = 5

const closeDuration = 620
const closeTimes = [1250, 1700, 2150]
const labelLead = 350
const gatherTimes = [900, 3000] as const
const legs = [
  [0, 1500],
  [2300, 3000],
  [4000, 4700],
  [6100, 7300],
] as const
const lineTimes = [100, 1350, 2850, 4550, 6500]
const wipedAt = 8500
const runDuration = 9000
const runFrom = 2700

// How far each collar has closed.
export function closedAt(time: number) {
  return closeTimes.map((from) => smooth(from, from + closeDuration, time))
}

// How far the loose cables have been pulled into place.
export function gatheredAt(time: number) {
  return smooth(...gatherTimes, time)
}

// Where the work is: the leg it is on, how far along it, and how many lines about it
// have been written. The label of a collar is written just before the collar closes.
export function runAt(time: number): Run {
  const since = Math.max(time - runFrom, 0)
  const clock = since % runDuration
  const leg = Math.max(legs.findLastIndex(([from]) => clock >= from), 0)
  const [from, to] = legs[leg]
  return {
    example: Math.floor(since / runDuration) % traces.length,
    labels: closeTimes.filter((from) => time >= from - labelLead).length,
    leg,
    lines: time < runFrom || clock >= wipedAt ? 0 : lineTimes.filter((due) => clock >= due).length,
    share: smooth(from, to, clock),
  }
}
