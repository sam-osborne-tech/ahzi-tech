// Moves a value the way a heavy thing moves: it takes a moment to start and comes to rest
// without swinging past its goal. The formula is exact, so slow frames do no harm.
export function createSpring(pull: number) {
  let at = 0
  let speed = 0

  return {
    get at() {
      return at
    },
    jump(to: number) {
      at = to
      speed = 0
    },
    step(goal: number, seconds: number) {
      const off = at - goal
      const push = (speed + pull * off) * seconds
      const rest = Math.exp(-pull * seconds)
      at = goal + (off + push) * rest
      speed = (speed - pull * push) * rest
      return at
    },
  }
}

// How far something gets towards its goal in this time, if it covers `rate` of the way a second.
export const share = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds)
