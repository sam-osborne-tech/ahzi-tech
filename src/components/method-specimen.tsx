import type { CSSProperties, ReactNode } from 'react'
import { siteContent, type ClauseBlockContent } from '../content/site-content'
import { ClauseLines } from './clause-lines'

const { specimen } = siteContent.method

const ruleStep = 2
const skillStep = 3
const registryStep = 5

// Written from the given step on. The stylesheet compares it with the step the
// reader has reached.
function Written({ children, from }: { children: ReactNode; from: number }) {
  return (
    <div className="written" style={{ '--from': from } as CSSProperties}>
      {children}
    </div>
  )
}

function SpecimenDraft() {
  return (
    <div className="specimen__draft">
      <p className="specimen__quote">{specimen.quote}</p>
      <ul className="specimen__questions">
        {specimen.questions.map((question, index) => (
          <li key={question} style={{ '--i': index } as CSSProperties}>
            {question}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SpecimenBlock({ from, heading, lines }: ClauseBlockContent & { from: number }) {
  return (
    <Written from={from}>
      <p className="specimen__heading">{heading}</p>
      <ClauseLines lines={lines} />
    </Written>
  )
}

function SpecimenRegistry() {
  return (
    <Written from={registryStep}>
      <dl className="specimen__registry">
        {specimen.registry.map(({ name, value }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Written>
  )
}

// One process as it gets written down. With no step given the whole document
// shows; with a step, only what exists by then.
export function MethodSpecimen({ step }: { step: number | null }) {
  const style = step === null ? undefined : ({ '--step': step } as CSSProperties)

  return (
    <figure className="specimen" data-staged={step === null ? undefined : true} style={style}>
      <div className="specimen__sheet">
        <p className="specimen__title">{specimen.title}</p>
        <SpecimenDraft />
        <SpecimenBlock from={ruleStep} {...specimen.rule} />
        <SpecimenBlock from={skillStep} {...specimen.skill} />
        <SpecimenRegistry />
      </div>
      <figcaption className="specimen__caption">{specimen.caption}</figcaption>
    </figure>
  )
}
