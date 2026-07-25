import type { ComponentProps } from 'react'
import { cn } from '../../lib/utils'

export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-md bg-[var(--surface-raised)] px-3 py-1 text-xs font-medium uppercase text-[var(--accent-muted)] shadow-[var(--control-shadow)]',
        className,
      )}
      data-slot="badge"
      {...props}
    />
  )
}
