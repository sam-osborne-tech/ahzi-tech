import type { ComponentProps } from 'react'

type ButtonProps = ComponentProps<'a'> & {
  variant?: 'outline' | 'solid'
}

export function Button({ variant = 'solid', ...props }: ButtonProps) {
  return <a className={`button button--${variant}`} {...props} />
}
