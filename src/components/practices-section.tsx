import { useCallback, useState } from 'react'
import { siteContent, type PracticeContent } from '../content/site-content'
import { cloudTurns, itemAt, ringTurns } from '../lib/turns'
import { ArrowGlyph } from './arrow-glyph'
import { Engraving } from './engraving'
import { WrittenTitle } from './written-title'

type PracticeCopyProps = PracticeContent & {
  litItem: number
}

const { practices } = siteContent
const turnsOf = { cloud: cloudTurns, rings: ringTurns }

function PracticeCopy({ body, items, link, litItem, title }: PracticeCopyProps) {
  return (
    <div className="practice__copy">
      <WrittenTitle className="practice__title" text={title} />
      <p className="practice__body">{body}</p>
      <ul className="practice__items">
        {items.map((item, index) => (
          <li data-lit={index === litItem || undefined} key={item}>
            {item}
          </li>
        ))}
      </ul>
      <a className="arrow-link" href={link.target}>
        {link.label}
        <ArrowGlyph />
      </a>
    </div>
  )
}

// The items light up one after another, in step with the drawing above them.
function Practice(practice: PracticeContent) {
  const { engraving, id } = practice
  const [litItem, setLitItem] = useState(-1)
  const follow = useCallback(
    (time: number) => setLitItem(itemAt(time, turnsOf[engraving])),
    [engraving],
  )

  return (
    <article className="practice" data-engraved id={id}>
      <Engraving className="practice__engraving" kind={engraving} onTime={follow} />
      <PracticeCopy {...practice} litItem={litItem} />
    </article>
  )
}

// The two kinds of work, side by side and equal in weight.
export function PracticesSection() {
  return (
    <section aria-label={practices.label} className="practices" id="practices">
      {practices.items.map((practice) => (
        <Practice key={practice.id} {...practice} />
      ))}
    </section>
  )
}
