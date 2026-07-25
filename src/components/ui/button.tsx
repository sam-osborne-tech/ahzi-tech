import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex h-11 items-center justify-center gap-2 rounded-md border border-transparent px-5 text-sm font-medium transition-[background-color,box-shadow,color,translate] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] aria-disabled:pointer-events-none aria-disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--action)] text-[var(--action-foreground)] hover:bg-[var(--action-hover)] active:bg-[var(--action-pressed)]',
        outline:
          'bg-[var(--surface-raised)] text-[var(--foreground)] shadow-[var(--control-shadow)] hover:bg-[var(--surface-selected)]',
        ghost:
          'border-transparent bg-transparent text-[var(--foreground-muted)] hover:text-[var(--foreground)]',
      },
      size: {
        default: 'h-11 px-5',
        sm: 'h-9 px-3',
        lg: 'h-12 px-6 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

type ButtonProps = ComponentProps<'a'> &
  VariantProps<typeof buttonVariants> & {
    disabled?: boolean
  }

export function Button({
  className,
  variant,
  size,
  disabled,
  href,
  onClick,
  tabIndex,
  ...props
}: ButtonProps) {
  return (
    <a
      aria-disabled={disabled || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      data-slot="button"
      href={disabled ? undefined : href}
      onClick={
        disabled
          ? (event) => {
              event.preventDefault()
            }
          : onClick
      }
      tabIndex={disabled ? -1 : tabIndex}
      {...props}
    />
  )
}
