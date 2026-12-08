import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react'
import { Link } from 'react-router-dom'

type ButtonVariant = 'primary' | 'secondary' | 'text'

type ButtonStyleProps = {
  children: ReactNode
  variant?: ButtonVariant
  className?: string
}

type LinkButtonProps = ButtonStyleProps & {
  to: string
  onClick?: MouseEventHandler<HTMLAnchorElement>
}

type NativeButtonProps = ButtonStyleProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    to?: never
  }

const baseStyles =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-forest text-white hover:bg-forest-dark',
  secondary: 'border border-ink/15 bg-white/70 text-ink hover:border-forest/40 hover:bg-white',
  text: 'bg-transparent px-3 text-ink-soft hover:text-forest',
}

function getButtonClassName(variant: ButtonVariant, className = '') {
  return `${baseStyles} ${variants[variant]} ${className}`.trim()
}

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { children, variant = 'primary', className } = props
  const classes = getButtonClassName(variant, className)

  if ('to' in props && typeof props.to === 'string') {
    return (
      <Link to={props.to} className={classes} onClick={props.onClick}>
        {children}
      </Link>
    )
  }

  const { children: _, variant: __, className: ___, ...buttonProps } = props
  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  )
}
