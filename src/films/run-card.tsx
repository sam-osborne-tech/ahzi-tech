import type { RunId } from '../content/landing-content'
import type { Signal } from '../scenes/scene'

type RunCardProps = { onSignal?: (signal: Signal) => void; opensWith?: RunId }

export function RunCard({ opensWith }: RunCardProps) {
  return <div className="run-card" data-run={opensWith} />
}
