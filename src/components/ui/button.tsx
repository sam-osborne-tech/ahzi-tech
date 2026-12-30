import type { ComponentProps } from 'react'

type ButtonProps = ComponentProps<'a'> & {
  variant?: 'dark' | 'quiet' | 'solid'
}

export function Button({ variant = 'solid', ...props }: ButtonProps) {
  return <a className={`button button--${variant}`} {...props} />
}
