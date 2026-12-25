import { useRef } from 'react'
import { siteContent } from '../content/site-content'
import { MethodSpecimen } from './method-specimen'
import { useActiveStep } from './use-active-step'
import { WrittenTitle } from './written-title'

const { method } = siteContent

function MethodSteps({ step }: { step: number | null }) {
  return method.steps.map(({ body, id, title }, index) => (
    <li className="method__step" data-active={step === index + 1 || undefined} id={id} key={id}>
      <h3>{title}</h3>
      <p>{body}</p>
    </li>
  ))
}

function MethodIntro() {
  return (
    <div className="method__intro">
      <WrittenTitle text={method.title} />
      <p data-reveal>{method.body}</p>
    </div>
  )
}

// How the work is done: the steps on one side, and beside them the document they
// produce, written line by line as the reader scrolls.
export function MethodSection() {
  const listRef = useRef<HTMLOListElement>(null)
  const step = useActiveStep(listRef)

  return (
    <section className="method" id="method">
      <MethodIntro />
      <div className="method__grid" data-staged={step === null ? undefined : true}>
        <ol className="method__steps" ref={listRef}>
          <MethodSteps step={step} />
        </ol>
        <div className="method__stage">
          <MethodSpecimen step={step} />
        </div>
      </div>
    </section>
  )
}
