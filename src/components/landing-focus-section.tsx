import {
  salesforcePractice,
  type LandingLink,
  type LandingPage,
  type LandingPoint,
  type LandingRow,
} from '../content/landing-content'
import { ArrowGlyph } from './arrow-glyph'
import { Engraving } from './engraving'
import { WrittenTitle } from './written-title'

function PointRows({ rows }: { rows: readonly LandingRow[] }) {
  return (
    <dl className="focus__rows">
      {rows.map(({ detail, term }) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  )
}

function PointLinks({ links }: { links: readonly LandingLink[] }) {
  return (
    <ul className="focus__links">
      {links.map(({ label, target }) => (
        <li key={target}>
          <a className="arrow-link" href={target}>
            {label}
            <ArrowGlyph />
          </a>
        </li>
      ))}
    </ul>
  )
}

function FocusPoint({ point }: { point: LandingPoint }) {
  const { body, links, rows, title } = point

  return (
    <li data-reveal>
      <h3>{title}</h3>
      <p>{body}</p>
      {rows ? <PointRows rows={rows} /> : null}
      {links ? <PointLinks links={links} /> : null}
    </li>
  )
}

function FocusPoints({ points }: Pick<LandingPage, 'points'>) {
  return (
    <ul className="focus__points">
      {points.map((point) => (
        <FocusPoint key={point.title} point={point} />
      ))}
    </ul>
  )
}

// What a focused page covers, listed directly under its first screen beside the
// engraving of the practice it belongs to.
export function LandingFocusSection({ landing }: { landing: LandingPage }) {
  const engraving = landing.practice === salesforcePractice ? 'cloud' : 'rings'

  return (
    <section className="focus" data-engraved id="focus">
      <div className="focus__lead">
        <WrittenTitle text={landing.pointsTitle} />
        <Engraving className="focus__engraving" kind={engraving} />
      </div>
      <FocusPoints points={landing.points} />
    </section>
  )
}
