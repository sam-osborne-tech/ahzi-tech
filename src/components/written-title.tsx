type WrittenTitleProps = {
  className?: string
  level?: 'h2' | 'h3'
  text: string
}

// A headline that is written on from left to right as it scrolls in. The clip
// sits on the text and not on the heading, because an observer counts a fully
// clipped heading as off screen.
export function WrittenTitle({ className, level: Level = 'h2', text }: WrittenTitleProps) {
  return (
    <Level className={className ? `display ${className}` : 'display'} data-reveal="write">
      <span className="written-title">{text}</span>
    </Level>
  )
}
