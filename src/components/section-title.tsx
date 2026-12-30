import { SplitWords } from './split-words'

type SectionTitleProps = {
  className?: string
  id?: string
  text: string
}

// A headline whose words rise into place when it scrolls in.
export function SectionTitle({ className, id, text }: SectionTitleProps) {
  return (
    <h2 className={className ? `display ${className}` : 'display'} data-reveal="title" id={id}>
      <SplitWords text={text} />
    </h2>
  )
}
