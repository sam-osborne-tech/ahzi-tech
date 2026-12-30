import { stationAt } from './mark-layout'
import type { Signal } from './scene'
import { createSpring, share } from './spring'

// The light that carries a piece of work from a ring down through the bundle.
type Lamp = { power: number; way: ReturnType<typeof createSpring> }

const travel = 2.7
const fade = 4.5
const out = 0.02
const arrival = 0.955
const stationWidth = 0.04
const heatLasts = 1.15
const heatRises = 5

export function createJourney() {
  const lamps: Lamp[] = [0, 1, 2, 3, 4].map(() => ({ power: 0, way: createSpring(travel) }))
  let aim: Signal | undefined
  let hasArrived = false
  let heat = 0
  let warmth = 0

  const move = (lamp: Lamp, goal: number, seconds: number) => {
    // A light never runs back up. It goes out and appears again further up.
    const mustJump = goal < lamp.way.at - 0.02
    const isLit = !mustJump && !hasArrived
    lamp.power += ((isLit ? 1 : 0) - lamp.power) * share(fade, seconds)
    if (mustJump && lamp.power < out) lamp.way.jump(goal)
    else if (!mustJump) lamp.way.step(goal, seconds)
    if (goal < 1 || mustJump) hasArrived = false
    else if (!hasArrived && lamp.way.at > arrival) {
      hasArrived = true
      heat = 1
    }
  }

  const rest = (lamp: Lamp, seconds: number) => {
    lamp.power -= lamp.power * share(fade, seconds)
    if (lamp.power < out) lamp.way.jump(0)
  }

  return {
    lamps,
    send(signal: Signal | undefined) {
      if (signal?.end !== aim?.end) hasArrived = false
      aim = signal
    },
    // How brightly the light stands in each collar.
    stations: () =>
      stationAt.map((station) =>
        Math.max(...lamps.map(({ power, way }) => power * Math.exp(-(((way.at - station) / stationWidth) ** 2)))),
      ),
    step(seconds: number) {
      lamps.forEach((lamp, end) => {
        if (aim?.end === end) move(lamp, aim.at, seconds)
        else rest(lamp, seconds)
      })
      heat -= heat * share(heatLasts, seconds)
      warmth += (heat - warmth) * share(heatRises, seconds)
      return warmth
    },
  }
}
