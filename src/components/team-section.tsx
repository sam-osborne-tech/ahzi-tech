import { siteContent } from '../content/site-content'
import { Engraving } from './engraving'
import { WrittenTitle } from './written-title'

const { team } = siteContent

function TeamFacts() {
  return (
    <div className="team__facts">
      {team.facts.map((fact) => (
        <p data-reveal key={fact}>
          {fact}
        </p>
      ))}
    </div>
  )
}

// The engineers behind the work, and what they have done, beside a globe on which
// lights go from place to place.
export function TeamSection() {
  return (
    <section className="team" id="team">
      <div className="intro">
        <WrittenTitle text={team.title} />
        <p data-reveal>{team.body}</p>
      </div>
      <div className="team__world" data-engraved>
        <Engraving className="team__globe" kind="globe" />
        <TeamFacts />
      </div>
    </section>
  )
}
