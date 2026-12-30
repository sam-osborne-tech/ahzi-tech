import { togglePause, usePaused } from '../lib/pause'
import { PauseIcon, PlayIcon } from './icons'

// Stops everything on the page that moves by itself, and starts it again.
export function PauseButton() {
  const paused = usePaused()

  return (
    <button className="film-pause" onClick={togglePause} type="button">
      {paused ? <PlayIcon /> : <PauseIcon />}
      <span>{paused ? 'Play' : 'Pause'}</span>
    </button>
  )
}
