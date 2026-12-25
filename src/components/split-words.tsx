import { Fragment, type CSSProperties } from 'react'

function wordStyle(index: number) {
  return { '--i': index } as CSSProperties
}

// Each word rises out of its own clipped box, so the headline can wrap at any
// width and still arrive word by word.
export function SplitWords({ text }: { text: string }) {
  return text.split(' ').map((word, index) => (
    <Fragment key={`${index}-${word}`}>
      {index > 0 ? ' ' : null}
      <span className="word">
        <span className="word__in" style={wordStyle(index)}>
          {word}
        </span>
      </span>
    </Fragment>
  ))
}
