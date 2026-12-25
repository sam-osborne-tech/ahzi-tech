import { salesforcePractice, type LandingPage } from '../content/landing-content'
import { Engraving } from './engraving'
import { WrittenTitle } from './written-title'

function FocusPoints({ points }: Pick<LandingPage, 'points'>) {
  return (
    <ul className="focus__points">
      {points.map(({ body, title }) => (
        <li data-reveal key={title}>
          <h3>{title}</h3>
          <p>{body}</p>
        </li>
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
