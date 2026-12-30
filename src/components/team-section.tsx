import { siteContent } from '../content/site-content'
import { Scene } from '../scenes/scene'
import { LineGround } from './line-ground'
import { SectionTitle } from './section-title'

const { team } = siteContent

export function TeamSection() {
  return (
    <section className="team" id="team">
      <LineGround />
      <Scene className="team__globe" kind="globe" />
      <div className="team__words">
        <SectionTitle text={team.title} />
        <p data-reveal>{team.body}</p>
      </div>
    </section>
  )
}
