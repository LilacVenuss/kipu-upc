import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '@/shared/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'md' | 'sm'

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', block = true) {
  return cn(
    'pressable inline-flex items-center justify-center gap-2 rounded-full font-semibold select-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    size === 'md' ? 'h-13 px-6 text-base' : 'h-11 px-4 text-sm',
    block && 'w-full',
    variant === 'primary' && 'bg-primary text-on-primary shadow-[0_6px_16px_rgb(22_224_133/0.28)]',
    variant === 'secondary' && 'bg-surface text-kipu-dark ring-1 ring-line ring-inset',
    variant === 'ghost' && 'text-link',
    variant === 'danger' && 'bg-danger-soft text-danger',
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
  loading?: boolean
  icon?: LucideIcon
}

/**
 * En estado de carga el texto no se mueve: el spinner ocupa el lugar del icono,
 * o se superpone a la izquierda si el botón no tiene icono.
 */
export function Button({ variant, size, block, loading, icon: Icon, children, className, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClass(variant, size, block), 'relative aria-busy:cursor-wait aria-busy:opacity-100', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {Icon ? (
        loading ? (
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
        ) : (
          <Icon className="size-5" strokeWidth={2} aria-hidden />
        )
      ) : (
        loading && <LoaderCircle className="absolute left-4 size-5 animate-spin" aria-hidden />
      )}
      {children}
    </button>
  )
}

interface ButtonLinkProps extends LinkProps {
  variant?: Variant
  size?: Size
  block?: boolean
  icon?: LucideIcon
  children: ReactNode
}

export function ButtonLink({ variant, size, block, icon: Icon, children, className, ...rest }: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClass(variant, size, block), className)} {...rest}>
      {Icon && <Icon className="size-5" strokeWidth={2} aria-hidden />}
      {children}
    </Link>
  )
}

/** Acción primaria flotante sobre el bottom nav (listas). */
export function Fab({ to, label, icon: Icon }: { to: string; label: string; icon: LucideIcon }) {
  return (
    <Link
      to={to}
      className="pressable fixed right-[max(16px,calc(50%-224px))] bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 inline-flex h-14 items-center gap-2 rounded-full bg-primary pr-6 pl-5 font-semibold text-on-primary shadow-[0_10px_24px_rgb(6_78_59/0.22)]"
    >
      <Icon className="size-5.5" strokeWidth={2.25} aria-hidden />
      {label}
    </Link>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon
  label: string
  tone?: 'plain' | 'soft'
}

export function IconButton({ icon: Icon, label, tone = 'plain', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'pressable inline-flex size-11 shrink-0 items-center justify-center rounded-full text-kipu-dark',
        tone === 'soft' ? 'bg-surface ring-1 ring-line ring-inset' : 'hover:bg-surface-soft',
        'disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      <Icon className="size-5.5" strokeWidth={1.75} aria-hidden />
    </button>
  )
}
