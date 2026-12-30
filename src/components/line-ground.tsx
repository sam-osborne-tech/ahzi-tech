import { useRef } from 'react'
import type { LandingPractice } from '../content/landing-content'
import { useEngraving } from './use-engraving'

const linesOf = { harness: 'rings', salesforce: 'cloud' } as const

// Engraved lines that drift behind a section. On the colour of a practice they draw its
// emblem, and anywhere else a curtain.
export function LineGround({ practice }: { practice?: LandingPractice }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEngraving(ref, practice ? linesOf[practice] : 'drape')
  return (
    <div aria-hidden="true" className="ground">
      <canvas ref={ref} />
    </div>
  )
}
