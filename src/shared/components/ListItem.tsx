import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { To } from 'react-router'
import { CardLink } from '@/shared/ui/Card'

/** Fila de lista navegable: leading + título/subtítulo + trailing. Máximo 3 datos. */
export function ListItem({ to, leading, title, subtitle, trailing, index }: { to: To; leading?: ReactNode; title: ReactNode; subtitle?: ReactNode; trailing?: ReactNode; index?: number }) {
  return (
    <li>
      <CardLink to={to} index={index} className="flex items-center gap-3.5">
        {leading}
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{title}</div>
          {subtitle && <div className="mt-0.5 truncate text-sm text-muted">{subtitle}</div>}
        </div>
        {trailing && <div className="flex shrink-0 flex-col items-end gap-1">{trailing}</div>}
        <ChevronRight className="-mr-1 size-5 shrink-0 text-muted/60" aria-hidden />
      </CardLink>
    </li>
  )
}
