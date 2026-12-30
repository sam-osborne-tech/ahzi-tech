import {
  salesforcePractice,
  type LandingCode,
  type LandingLink,
  type LandingPage,
  type LandingPoint,
  type LandingRow,
} from '../content/landing-content'
import { exampleText } from '../content/examples'
import { isGuide } from '../lib/guides'
import { Still } from '../scenes/scene'
import { ArrowGlyph } from './arrow-glyph'
import { LineGround } from './line-ground'
import { PracticeFilm } from './practices-section'
import { SectionTitle } from './section-title'

type FocusProps = {
  landing: LandingPage
}

function PointRows({ rows }: { rows: readonly LandingRow[] }) {
  return (
    <dl className="rows">
      {rows.map(({ detail, term }) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  )
}

function PointCode({ code }: { code: LandingCode }) {
  return (
    <figure className="focus__code">
      <figcaption>{code.name}</figcaption>
      <pre>
        <code>{exampleText(code.file)}</code>
      </pre>
    </figure>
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
  const { body, code, id, links, rows, title } = point

  return (
    <li data-reveal id={id}>
      <h3>{title}</h3>
      {body ? <p>{body}</p> : null}
      {rows ? <PointRows rows={rows} /> : null}
      {code?.map((file) => <PointCode code={file} key={file.name} />)}
      {links ? <PointLinks links={links} /> : null}
    </li>
  )
}

// A service page shows the work itself on the colour of its practice, and then what that
// work covers.
function ServiceFocus({ landing }: FocusProps) {
  const { opensWith, points, pointsTitle, practice } = landing

  return (
    <section className="focus" data-practice={practice} id="focus">
      <LineGround practice={practice} />
      <PracticeFilm opensWith={opensWith} practice={practice} />
      <div className="focus__body">
        <SectionTitle text={pointsTitle} />
        <ul className="focus__points">
          {points.map((point) => (
            <FocusPoint key={point.title} point={point} />
          ))}
        </ul>
      </div>
    </section>
  )
}

// A guide is read from top to bottom, so its title stays beside the steps.
function GuideFocus({ landing }: FocusProps) {
  return (
    <section className="guide" data-practice={landing.practice} id="focus">
      <LineGround />
      <div className="guide__lead">
        <SectionTitle text={landing.pointsTitle} />
        <Still
          className="guide__still"
          kind={landing.practice === salesforcePractice ? 'cloud' : 'rings'}
        />
      </div>
      <ul className="guide__points">
        {landing.points.map((point) => (
          <FocusPoint key={point.title} point={point} />
        ))}
      </ul>
    </section>
  )
}

export function LandingFocusSection({ landing }: FocusProps) {
  return isGuide(landing) ? <GuideFocus landing={landing} /> : <ServiceFocus landing={landing} />
}
