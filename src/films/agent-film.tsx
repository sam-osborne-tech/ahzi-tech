import { useId, useState, type CSSProperties, type MouseEvent } from 'react'
import { channelIcons, tabIcons } from './channel-icons'
import { EvidenceSheet, Face, MarkedWords } from './evidence'
import { FilmTabs } from './film-tabs'
import { CheckIcon, Padlock, PointerIcon } from './icons'
import { LogoBloom } from './logo-bloom'
import { lengthsOf, momentProps } from './moments'
import { PauseButton } from './pause-button'
import { endOf, firstName, runs, stations, type Run, type RunId } from './runs'
import { useFilm } from './use-film'

const moments = [
  ['empty', 420],
  ['request', 2300],
  ['rules', 2500],
  ['skills', 3200],
  ['hooks', 3000],
  ['asks', 1600],
  ['points', 1000],
  ['presses', 850],
  ['filed', 5400],
] as const

const lengths = lengthsOf(moments)
const wholeRun = lengths.reduce((sum, length) => sum + length, 0)
const asks = 5
const presses = 7
const filed = 8

const tabs = runs.map(({ id, tab }) => ({ icon: tabIcons[id], id, label: tab }))

type DecisionProps = {
  approved: boolean
  byVisitor: boolean
  onAim: (aims: boolean) => void
  onApprove: (event: MouseEvent) => void
  run: Run
}

function Request({ request: { channel, from, time, words } }: Run) {
  return (
    <div className="film-request">
      <p className="film-request__from">
        <span className="film-request__face">
          <Face name={from} />
          {channelIcons[channel]}
        </span>
        <span className="film-name">{from}</span>
        <span>
          {channel}, {time}
        </span>
      </p>
      <p className="film-request__words">
        <MarkedWords words={words} />
      </p>
    </div>
  )
}

// The way from the request to the person, with a collar for each station.
function Steps({ steps }: Run) {
  return (
    <div className="film-steps">
      <span className="film-pipe" />
      <span className="film-bend">
        <span />
        <span />
      </span>
      <ol>
        {stations.map((station, index) => (
          <li className="film-step" data-station={station} key={station}>
            <span className="film-collar">
              <span>{station}</span>
            </span>
            <span className="film-step__line">{steps[index]}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Hold({ byVisitor, run }: Pick<DecisionProps, 'byVisitor' | 'run'>) {
  const name = firstName(run.approval.by)

  return (
    <div className="film-hold">
      <Padlock />
      <p className="film-hold__title film-name">
        <span>Held for {name}</span>
        <span>Released by {byVisitor ? 'You' : name}</span>
      </p>
      <ul>
        {run.checks.map((check) => (
          <li key={check}>
            <span className="film-check">
              <CheckIcon />
            </span>
            {check}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Question({ approval: { by, question } }: Run) {
  return (
    <div aria-hidden="true" className="film-ask">
      <p className="film-ask__by">
        <Face name={by.name} />
        <span className="film-name">{by.name}</span>
        <span>{by.role}</span>
      </p>
      <p className="film-ask__question">{question}</p>
    </div>
  )
}

function Filed({ record: { facts, title } }: Run) {
  return (
    <div aria-hidden="true" className="film-filed">
      <p className="film-filed__title">
        <span className="film-check">
          <CheckIcon />
        </span>
        <span>{title}</span>
      </p>
      <dl>
        {facts.map(({ name, value }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

// The plate of the person, which becomes the record once the key is pressed.
function Decision({ approved, byVisitor, onAim, onApprove, run }: DecisionProps) {
  const { by, button } = run.approval

  return (
    <div className="film-decision">
      <Question {...run} />
      <Filed {...run} />
      <span className="film-sheen" />
      <div className="film-press">
        <button
          aria-disabled={approved}
          className="film-key"
          onBlur={() => onAim(false)}
          onClick={approved ? undefined : onApprove}
          onFocus={() => onAim(true)}
          onPointerEnter={() => onAim(true)}
          onPointerLeave={() => onAim(false)}
          type="button"
        >
          <span className="film-key__face">
            <span aria-hidden={approved}>{button}</span>
            <span aria-hidden={!approved}>
              <CheckIcon />
              Approved
            </span>
          </span>
        </button>
        <p aria-hidden="true" className="film-press__by">
          <span>You can press it too</span>
          <span>by {byVisitor ? 'You' : by.name}</span>
        </p>
        <span aria-hidden="true" className="film-pointer">
          <PointerIcon />
        </span>
        {byVisitor ? <LogoBloom /> : null}
      </div>
    </div>
  )
}

type SceneProps = Omit<DecisionProps, 'approved'> & { at: number }

function Scene({ at, byVisitor, onAim, onApprove, run }: SceneProps) {
  return (
    <div
      className="film-scene"
      data-by-visitor={byVisitor ? '' : undefined}
      {...momentProps(moments, at)}
    >
      <div aria-hidden="true" className="film-work">
        <Request {...run} />
        <Steps {...run} />
      </div>
      <div className="film-stage">
        <div aria-hidden="true" className="film-evidence">
          <EvidenceSheet evidence={run.evidence} state={run.state} />
          <Hold byVisitor={byVisitor} run={run} />
        </div>
        <Decision
          approved={at >= presses}
          byVisitor={byVisitor}
          onAim={onAim}
          onApprove={onApprove}
          run={run}
        />
      </div>
    </div>
  )
}

// How far the chosen tab has filled at the end of this moment, and how long that takes.
function clockStyle(at: number) {
  const spent = lengths.slice(0, at + 1).reduce((sum, length) => sum + length, 0)

  return { '--spent': spent / wholeRun, '--time': `${lengths[at]}ms` } as CSSProperties
}

// One piece of work from the request to the finished record, with five examples.
export function AgentFilm({ opensWith }: { opensWith?: RunId }) {
  const panel = useId()
  const film = useFilm({ moments: lengths, opensAt: endOf(opensWith), runs: runs.length })
  const [approvedIn, setApprovedIn] = useState<number>()
  const { choose, goTo, ref, take, waitAt } = film
  const byVisitor = approvedIn === take
  const shown = runs[film.run]

  // With the keyboard the focus stays on the key, so the film waits there at the end.
  const approve = ({ detail }: MouseEvent) => {
    setApprovedIn(take)
    waitAt(detail === 0 ? filed : undefined)
    goTo(presses)
  }

  return (
    <figure className="film" data-begun={film.begun ? '' : undefined} ref={ref}>
      <div className="film__window">
        <FilmTabs
          chosen={film.run}
          label="Examples"
          onChoose={choose}
          panel={panel}
          style={clockStyle(film.moment)}
          tabs={tabs}
        />
        <div aria-label={shown.tab} className="film__scenes" id={panel} role="tabpanel">
          <p className="sr-only">{shown.spoken}</p>
          {runs.map((run, index) => (
            <Scene
              at={index === film.run ? film.moment : 0}
              byVisitor={byVisitor && index === film.run}
              key={run.id}
              onAim={(aims) => waitAt(aims ? asks : undefined)}
              onApprove={approve}
              run={run}
            />
          ))}
        </div>
        <p className="sr-only" role="status">
          {byVisitor ? `Approved. ${shown.record.title}.` : null}
        </p>
        <div className="film__foot">
          <p>An example. All names are invented.</p>
          <PauseButton />
        </div>
      </div>
    </figure>
  )
}
