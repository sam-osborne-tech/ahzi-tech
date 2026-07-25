export const foregroundHoverClass =
  'rounded-sm transition-colors duration-150 hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]'
export const iconControlClass = `control-surface rounded-md p-2 text-[var(--foreground-muted)] ${foregroundHoverClass}`
export const secondaryActionClass = `control-surface inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm text-[var(--foreground-muted)] ${foregroundHoverClass}`
export const footerLinkClass = foregroundHoverClass
