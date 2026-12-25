import { useCallback, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import type { RunId } from '../content/landing-content'
import { siteContent, type RunContent } from '../content/site-content'
import { isPaused, onPauseChange, togglePause } from '../lib/motion'
import { labelCount, linesPerExample, runAt } from '../lib/run'
import { Engraving } from './engraving'

const { note, pause, picture, play, runs, stations } = siteContent.hero

type Written = {
  example: number
  labels: number
  lines: number
}

const everything: Written = { example: 0, labels: labelCount, lines: linesPerExample }

// Follows the clock of the drawing and reports only when there is more to write.
function useWritten() {
  const [written, setWritten] = useState(everything)
  const last = useRef(everything)
  const follow = useCallback((time: number) => {
    const { example, labels, lines } = runAt(time)
    const before = last.current
    if (example === before.example && labels === before.labels && lines === before.lines) return
    last.current = { example, labels, lines }
    setWritten(last.current)
  }, [])
  return { follow, written }
}

function writtenFrom(position: number) {
  return { '--from': position } as CSSProperties
}

function RunLines({ done, lines, request }: RunContent) {
  return (
    <>
      <p className="run__request run__line" style={writtenFrom(1)}>{request}</p>
      {stations.map((station, index) => (
        <div className="run__station" key={station}>
          <p className="run__label" data-station style={writtenFrom(index + 1)}>{station}</p>
          <p className="run__line" style={writtenFrom(index + 2)}>{lines[index]}</p>
        </div>
      ))}
      <p className="run__done run__line" style={writtenFrom(linesPerExample)}>{done}</p>
    </>
  )
}

function PauseButton() {
  const paused = useSyncExternalStore(onPauseChange, isPaused, () => false)

  return (
    <button className="run__pause" onClick={togglePause} type="button">
      {paused ? play : pause}
    </button>
  )
}

// The logo drawn as the harness it stands for, with one example after another running
// through it. The words beside it say what happens at every collar.
export function HarnessRun({ opensWith }: { opensWith?: RunId }) {
  const { follow, written: { example, labels, lines } } = useWritten()
  const first = Math.max(runs.findIndex(({ id }) => id === opensWith), 0)

  return (
    <figure aria-label={picture} className="harness">
      <Engraving className="harness__plate" kind="harness" onTime={follow} />
      <figcaption
        className="run"
        data-clears
        style={{ '--labels': labels, '--lines': lines } as CSSProperties}
      >
        <RunLines {...runs[(first + example) % runs.length]} />
        <p className="run__note">
          {note} <PauseButton />
        </p>
      </figcaption>
    </figure>
  )
}
