import { harnessPractice, type LandingPage, type LandingPractice } from '../content/landing-content'
import { siteContent, type PracticeContent } from '../content/site-content'
import { AgentFilm } from '../films/agent-film'
import { RecordFilm } from '../films/record-film'
import { ArrowGlyph } from './arrow-glyph'
import { LineGround } from './line-ground'
import { SectionTitle } from './section-title'
import { Button } from './ui/button'

type FilmProps = Pick<LandingPage, 'opensWith'> & { practice: LandingPractice }

const { practices } = siteContent

export function PracticeFilm({ opensWith, practice }: FilmProps) {
  return practice === harnessPractice ? <AgentFilm opensWith={opensWith} /> : <RecordFilm />
}

function Practice({ body, id, link, practice, title }: PracticeContent) {
  return (
    <section className="practice" data-practice={practice} id={id}>
      <LineGround practice={practice} />
      <div className="practice__words">
        <SectionTitle className="practice__title" text={title} />
        <div className="practice__more" data-reveal>
          <p>{body}</p>
          <Button href={link.target} variant="dark">
            {link.label}
            <ArrowGlyph />
          </Button>
        </div>
      </div>
      <PracticeFilm practice={practice} />
    </section>
  )
}

// The two kinds of work, equal in weight, each on its own colour.
export function PracticesSection() {
  return practices.items.map((practice) => <Practice key={practice.id} {...practice} />)
}
