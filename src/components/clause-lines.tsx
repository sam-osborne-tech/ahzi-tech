import type { CSSProperties } from 'react'
import type { ClauseContent, RevisionContent } from '../content/site-content'

function Revision({ note, now, was }: RevisionContent) {
  return (
    <>
      {' '}
      <del aria-hidden="true" className="clause__was">
        {was}
      </del>{' '}
      <ins className="clause__now">
        {now}
        <span className="sr-only">, previously {was}</span>
      </ins>
      <span className="clause__note">{note}</span>
    </>
  )
}

function Clause({ line, order }: { line: ClauseContent; order: number }) {
  const { hook, keyword, number, revision, text } = line

  return (
    <li className="clause" style={{ '--i': order } as CSSProperties}>
      <span className="clause__number">{number}</span>
      <span className="clause__text">
        <b>{keyword}</b> {text}
        {revision ? <Revision {...revision} /> : null}
      </span>
      {hook ? <span className="clause__hook">{hook}</span> : null}
    </li>
  )
}

// Numbered clauses with the number hung in the margin, the way a contract sets
// them.
export function ClauseLines({ lines }: { lines: readonly ClauseContent[] }) {
  return (
    <ol className="clauses">
      {lines.map((line, index) => (
        <Clause key={line.number} line={line} order={index} />
      ))}
    </ol>
  )
}
