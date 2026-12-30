import type { CSSProperties } from 'react'
import { siteContent, type StepContent } from '../content/site-content'
import { LineGround } from './line-ground'
import { ProcessPiece } from './process-piece'
import { SectionTitle } from './section-title'

const { steps, title } = siteContent.method

function Step({ index, step }: { index: number; step: StepContent }) {
  return (
    <li className="step" data-step={step.id} style={{ '--i': index } as CSSProperties}>
      <div className="step__words">
        <h3>{step.title}</h3>
        <p>{step.body}</p>
      </div>
      <ProcessPiece id={step.id} />
    </li>
  )
}

// How a harness gets made. The cards pile up as the page scrolls.
export function ProcessSection() {
  return (
    <section className="process" id="process">
      <LineGround />
      <SectionTitle text={title} />
      <ol className="process__steps">
        {steps.map((step, index) => (
          <Step index={index} key={step.id} step={step} />
        ))}
      </ol>
    </section>
  )
}
