import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

type DisclosureProps = {
  children: ReactNode
  className?: string
  defaultOpen?: boolean
  meta?: ReactNode
  summary: ReactNode
}

/**
 * Progressive disclosure for sections that carry real depth. The panel content
 * stays in the document when collapsed so it is still served to crawlers and to
 * the prerendered HTML, and it is marked inert so keyboard focus cannot land
 * inside a collapsed panel.
 */
export function Disclosure({
  children,
  className,
  defaultOpen = false,
  meta,
  summary,
}: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  const triggerId = useId()

  return (
    <div className={cn('disclosure', className)} data-open={open}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        className="disclosure__trigger"
        id={triggerId}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className="disclosure__summary">{summary}</span>
        {meta ? <span className="disclosure__meta">{meta}</span> : null}
        <ChevronDown aria-hidden="true" className="disclosure__chevron h-4 w-4" />
      </button>
      <div
        aria-labelledby={triggerId}
        className="disclosure__panel"
        id={panelId}
        inert={!open}
        role="region"
      >
        <div className="disclosure__panel-inner">{children}</div>
      </div>
    </div>
  )
}
