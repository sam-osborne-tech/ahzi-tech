import { siteContent } from '../content/site-content'
import { ClauseLines } from './clause-lines'
import { StepMarks } from './step-marks'
import { WrittenTitle } from './written-title'

// The harness Ahzi runs on, drawn one mark for each step it holds.
export function OwnHarnessSection() {
  const { body, excerpt, title } = siteContent.ownHarness

  return (
    <section className="own-harness" id="own-harness">
      <div className="intro">
        <WrittenTitle text={title} />
        <p data-reveal>{body}</p>
      </div>
      <StepMarks />
      <figure className="own-harness__excerpt" data-reveal>
        <figcaption>{excerpt.caption}</figcaption>
        <ClauseLines lines={excerpt.lines} />
      </figure>
    </section>
  )
}
