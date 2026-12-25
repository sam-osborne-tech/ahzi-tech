import { useRef } from 'react'
import type { EngravingKind } from '../lib/plates'
import { useEngraving } from './use-engraving'

type EngravingProps = {
  className: string
  kind: EngravingKind
  onTime?: (time: number) => void
}

export function Engraving({ className, kind, onTime }: EngravingProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEngraving(ref, kind, onTime)
  return <canvas aria-hidden="true" className={className} data-engraving={kind} ref={ref} />
}
