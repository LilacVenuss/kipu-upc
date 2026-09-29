import type { Moneda, Money as MoneyValue, PeriodoTasa, Rate as RateValue, TipoTasa } from '@/models'
import { cn } from '@/shared/lib/cn'
import { formatMoney, formatRate, moneyLabel, tasaSigla } from '@/shared/lib/format'

const sizes = {
  sm: 'text-[15px] font-semibold',
  md: 'text-lg font-bold',
  lg: 'text-[28px] leading-tight font-bold',
  xl: 'text-[36px] leading-none font-bold tracking-tight',
}

/** Monto formateado desde string. Nunca calcula. */
export function Money({ value, moneda, size = 'sm', className }: { value: MoneyValue; moneda: Moneda; size?: keyof typeof sizes; className?: string }) {
  return (
    <span className={cn('num whitespace-nowrap', sizes[size], className)} aria-label={moneyLabel(value, moneda)}>
      {formatMoney(value, moneda)}
    </span>
  )
}

/** Tasa con ≥7 decimales y su sigla (TEA, TNM…). */
export function Rate({ value, tipo, periodo, className }: { value: RateValue; tipo?: TipoTasa; periodo?: PeriodoTasa; className?: string }) {
  return (
    <span className={cn('num whitespace-nowrap', className)}>
      {formatRate(value)}
      {tipo && periodo && <span className="ml-1.5 text-xs font-bold text-muted">{tasaSigla(tipo, periodo)}</span>}
    </span>
  )
}
