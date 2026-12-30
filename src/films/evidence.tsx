import type { CSSProperties, ReactNode } from 'react'
import { CheckIcon } from './icons'
import { CrackedLamp } from './lamp'
import { initials, type Day, type Evidence, type Visit, type Words } from './runs'

type EvidenceOf<Kind extends Evidence['kind']> = Extract<Evidence, { kind: Kind }>

const hours = ['9 AM', '11', '1 PM', '3', '5']
const opens = 9
const openFor = 8.5

export function Face({ name }: { name: string }) {
  return <span className="film-face">{initials(name)}</span>
}

// Words of which some are marked, as with a highlighter.
export function MarkedWords({ words }: { words: Words }) {
  return words.map((word) =>
    typeof word === 'string' ? (
      word
    ) : (
      <mark data-words={word.marked} key={word.marked}>
        {word.marked}
      </mark>
    ),
  )
}

function Order({ facts, item, paid }: EvidenceOf<'order'>) {
  return (
    <div className="film-order">
      <CrackedLamp />
      <div className="film-order__words">
        <p className="film-name">{item}</p>
        <ul className="film-order__facts">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <p className="film-order__paid">{paid}</p>
      </div>
    </div>
  )
}

function Page({ after, before, clause, page, terms, title }: EvidenceOf<'page'>) {
  return (
    <div className="film-page">
      <p className="film-page__head">
        <span className="film-name">{title}</span>
        <span>{page}</span>
      </p>
      <p className="film-page__other">{before}</p>
      <p className="film-page__clause">
        <MarkedWords words={clause} />
      </p>
      <p className="film-page__other">{after}</p>
      <dl className="film-page__terms">
        {terms.map(({ name, page: found, value }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
            <dd className="film-page__found">{found}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Match({ account, owner, person, since }: EvidenceOf<'match'>) {
  return (
    <div className="film-match">
      <div className="film-match__half">
        <Face name={person.name} />
        <p className="film-name">{person.name}</p>
        <p>{person.role}</p>
        <p className="film-match__chip">{account}</p>
      </div>
      <span className="film-match__link" />
      <div className="film-match__half">
        <Face name={account} />
        <p className="film-name">{account}</p>
        <p>{since}</p>
        <p className="film-match__chip">{owner}</p>
      </div>
    </div>
  )
}

function placeOf({ from, to }: Visit) {
  return {
    '--from': (from - opens) / openFor,
    '--share': (to - from) / openFor,
  } as CSSProperties
}

function DayRow({ booked, free, technician }: Day) {
  return (
    <div className="film-day">
      <p className="film-day__name">{technician}</p>
      <div className="film-day__hours">
        {booked.map((visit) => (
          <span className="film-day__visit" key={visit.what} style={placeOf(visit)}>
            {visit.what}
          </span>
        ))}
        <span className="film-day__visit film-day__visit--free" style={placeOf(free)}>
          {free.what}
        </span>
      </div>
    </div>
  )
}

function Calendar({ date, days }: EvidenceOf<'calendar'>) {
  return (
    <div className="film-calendar">
      <p className="film-name">{date}</p>
      <p className="film-calendar__hours">
        {hours.map((hour) => (
          <span key={hour}>{hour}</span>
        ))}
      </p>
      {days.map((day) => (
        <DayRow key={day.technician} {...day} />
      ))}
    </div>
  )
}

function Letter({ body, from, hello, subject, to }: EvidenceOf<'letter'>) {
  return (
    <div className="film-letter">
      <p className="film-letter__to">
        <Face name={to} />
        <span className="film-name">{subject}</span>
        <span>To {to}</span>
      </p>
      <p className="film-letter__body">{hello}</p>
      <p className="film-letter__body">{body}</p>
      <p className="film-letter__body">
        <span className="film-name">{from.name}</span>
        <span>{from.role}</span>
      </p>
    </div>
  )
}

function EvidenceBody({ evidence }: { evidence: Evidence }): ReactNode {
  switch (evidence.kind) {
    case 'calendar':
      return <Calendar {...evidence} />
    case 'letter':
      return <Letter {...evidence} />
    case 'match':
      return <Match {...evidence} />
    case 'order':
      return <Order {...evidence} />
    case 'page':
      return <Page {...evidence} />
  }
}

type SheetProps = {
  evidence: Evidence
  state: readonly [before: string, after: string]
}

// The thing that was looked up or prepared, on paper, with a tag that says how far it is.
export function EvidenceSheet({ evidence, state: [before, after] }: SheetProps) {
  return (
    <div className="film-sheet" data-kind={evidence.kind}>
      <EvidenceBody evidence={evidence} />
      <p className="film-tag">
        <span>{before}</span>
        <span>
          <CheckIcon />
          {after}
        </span>
      </p>
    </div>
  )
}
