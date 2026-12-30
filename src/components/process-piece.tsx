import type { CSSProperties, ReactNode } from 'react'
import { processContent } from '../content/process-content'
import type { StepId } from '../content/site-content'

const { hooks, rules, skills, walk } = processContent

function turn(index: number) {
  return { '--turn': index } as CSSProperties
}

function CheckMark() {
  return (
    <svg aria-hidden="true" className="piece__check" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="12" />
      <path d="M10.6 17.2 5.9 12.500l2-2 2.700 2.700 5.500-5.800 2.100 2z" />
    </svg>
  )
}

function Walk() {
  return (
    <>
      <p className="piece__said">{walk.answer}</p>
      {walk.questions.map((question, index) => (
        <p className="piece__asked" key={question} style={turn(index + 1)}>
          {question}
        </p>
      ))}
    </>
  )
}

function Rules() {
  return rules.map(({ keyword, text }, index) => (
    <p className="piece__clause" key={keyword} style={turn(index)}>
      <strong>{keyword}</strong> {text}
    </p>
  ))
}

function Skills() {
  return (
    <ol>
      {skills.map((skill, index) => (
        <li className="piece__task" key={skill} style={turn(index)}>
          <CheckMark />
          {skill}
        </li>
      ))}
    </ol>
  )
}

function Hooks() {
  return (
    <>
      <p className="piece__action">
        {hooks.action}
        <strong>{hooks.amount}</strong>
      </p>
      <p className="piece__gate">
        <span className="piece__held">{hooks.held}</span>
        <span className="piece__approved">
          <CheckMark />
          {hooks.approved}
        </span>
      </p>
    </>
  )
}

const pieces: Record<StepId, () => ReactNode> = {
  hooks: Hooks,
  rules: Rules,
  skills: Skills,
  walk: Walk,
}

// The picture on each card of the process, made of the thing that step produces.
export function ProcessPiece({ id }: { id: StepId }) {
  const Piece = pieces[id]

  return (
    <div className="piece" data-piece={id} data-reveal="play">
      <Piece />
    </div>
  )
}
