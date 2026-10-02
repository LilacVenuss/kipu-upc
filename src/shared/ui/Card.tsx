import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '@/shared/lib/cn'

const base = 'rounded-card bg-surface shadow-card'

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(base, 'p-5', className)} {...rest} />
}

/** Card navegable. `index` activa la entrada escalonada en listas. */
export function CardLink({ className, index, style, ...rest }: LinkProps & { index?: number }) {
  return (
    <Link
      className={cn(base, 'pressable block p-4', index !== undefined && 'rise', className)}
      style={index !== undefined ? ({ ...style, '--i': index } as CSSProperties) : style}
      {...rest}
    />
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-7 mb-3 flex items-center justify-between gap-3 px-1">
      <h2 className="text-lg leading-snug font-bold text-text">{children}</h2>
      {action}
    </div>
  )
}
