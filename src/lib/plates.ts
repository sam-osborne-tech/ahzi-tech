import { createCloud } from './cloud'
import type { Plate } from './engraving'
import { createRings } from './rings'
import { createDrape, type SurfaceFactory } from './surfaces'

export type EngravingKind = 'cloud' | 'drape' | 'rings'

// `still` is the moment that is drawn when nothing may move.
export type PlatePlan = {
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
