import { createCloud } from './cloud'
import type { Plate } from './engraving'
import { createGlobe, relief, tilt } from './globe'
import { createHarness } from './harness'
import { createRings } from './rings'
import { createDrape, type SurfaceFactory } from './surfaces'

export type EngravingKind = 'cloud' | 'drape' | 'globe' | 'harness' | 'rings'

// `clears` leaves room for the words that share the plate. `still` is the moment that
// is drawn when nothing may move.
export type PlatePlan = {
  clears?: boolean
  createSurface: SurfaceFactory
  gap: number
  plate: Plate
  still: number
}

export const plans: Record<EngravingKind, PlatePlan> = {
  cloud: {
    createSurface: createCloud,
    gap: 6,
    plate: {
      contrast: 1.8,
      edge: 60,
      ground: 0.12,
      hairline: 0.2,
      lift: 0.22,
      overscan: 0,
      sample: 4,
      shade: [0.05, 0.83],
      signal: 3.2,
    },
    still: 0,
  },
  drape: {
    clears: true,
    createSurface: createDrape,
    gap: 8,
    plate: {
      contrast: 2.7,
      edge: 0,
      ground: 0,
      hairline: 0.3,
      lift: 0.8,
      overscan: 180,
      sample: 6,
      shade: [0.04, 0.84],
      signal: 0,
    },
    still: 5000,
  },
  globe: {
    createSurface: createGlobe,
    gap: 6,
    plate: {
      contrast: 1.3,
      edge: 0,
      ground: 0.12,
      hairline: 0.2,
      lift: -Math.sin(tilt) / relief,
      overscan: 0,
      sample: 3,
      shade: [0.1, 0.86],
      signal: 4,
    },
    still: 5000,
  },
  harness: {
    createSurface: createHarness,
    gap: 3,
    plate: {
      contrast: 2.2,
      edge: 6,
      ground: 0,
      hairline: 0.25,
      lift: 0.4,
      overscan: 0,
      sample: 2,
      shade: [0.06, 0.9],
      signal: 0,
    },
    still: 9400,
  },
  rings: {
    createSurface: createRings,
    gap: 6,
    plate: {
      contrast: 1.8,
      edge: 16,
      ground: 0.12,
      hairline: 0.18,
      lift: 0.3,
      overscan: 0,
      sample: 2,
      shade: [0.05, 0.83],
      signal: 0,
    },
    still: 0,
  },
}
