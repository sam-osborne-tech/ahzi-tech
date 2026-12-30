import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

export type Tab = {
  icon: ReactNode
  id: string
  label: string
}

type FilmTabsProps = {
  chosen: number
  label: string
  onChoose: (index: number) => void
  panel: string
  style?: CSSProperties
  tabs: readonly Tab[]
}

function tabAfter(key: string, chosen: number, count: number) {
  switch (key) {
    case 'ArrowLeft':
      return (chosen + count - 1) % count
    case 'ArrowRight':
      return (chosen + 1) % count
    case 'End':
      return count - 1
    case 'Home':
      return 0
  }
}

export function FilmTabs({ chosen, label, onChoose, panel, style, tabs }: FilmTabsProps) {
  const list = useRef<HTMLDivElement>(null)

  const move = (event: KeyboardEvent) => {
    const next = tabAfter(event.key, chosen, tabs.length)
    if (next === undefined) return

    event.preventDefault()
    list.current?.querySelectorAll('button')[next].focus()
    onChoose(next)
  }

  return (
    <div
      aria-label={label}
      className="film-tabs"
      onKeyDown={move}
      ref={list}
      role="tablist"
      style={style}
    >
      {tabs.map((tab, index) => (
        <button
          aria-controls={panel}
          aria-selected={index === chosen}
          className="film-tab"
          key={tab.id}
          onClick={() => onChoose(index)}
          role="tab"
          tabIndex={index === chosen ? 0 : -1}
          type="button"
        >
          <span className="film-tab__spent" />
          {tab.icon}
          <span className="film-tab__label">{tab.label}</span>
        </button>
      ))}
    </div>
  )
}
