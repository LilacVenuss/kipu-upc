import type { ISODate, Moneda, Money, PeriodoTasa, Rate, TipoTasa } from '@/models'
import { Decimal } from './decimal'

const LOCALE = 'es-PE'

const monedaNombre: Record<Moneda, string> = { PEN: 'soles', USD: 'dólares' }

const moneyFormatters = new Map<Moneda, Intl.NumberFormat>()
function moneyFormatter(moneda: Moneda) {
  let f = moneyFormatters.get(moneda)
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: moneda,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    moneyFormatters.set(moneda, f)
  }
  return f
}

/** Formatea un monto string sin pasar por float. */
export function formatMoney(value: Money, moneda: Moneda): string {
  const fixed = new Decimal(value).toFixed(2)
  // Intl acepta strings decimales exactos (Intl.NumberFormat v3)
  return moneyFormatter(moneda).format(fixed as unknown as number)
}

export function moneyLabel(value: Money, moneda: Moneda): string {
  return `${new Decimal(value).toFixed(2)} ${monedaNombre[moneda]}`
}

export function monedaSimbolo(moneda: Moneda): string {
  return moneda === 'PEN' ? 'S/' : 'US$'
}

/** Muestra la tasa con al menos 7 decimales, sin redondear decimales extra. */
export function formatRate(value: Rate): string {
  const d = new Decimal(value)
  return `${d.toFixed(Math.max(7, d.decimalPlaces()))} %`
}

export function tasaSigla(tipo: TipoTasa, periodo: PeriodoTasa): string {
  return `T${tipo === 'EFECTIVA' ? 'E' : 'N'}${periodo === 'ANUAL' ? 'A' : 'M'}`
}

function parseISODate(value: ISODate): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' })
const shortDateFormatter = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: 'short' })

export function formatDate(value: ISODate): string {
  return dateFormatter.format(parseISODate(value)).replace('.', '')
}

export function formatShortDate(value: ISODate): string {
  const parts = shortDateFormatter.formatToParts(parseISODate(value))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('day')} ${get('month').replace('.', '')}`
}

export function todayISO(): ISODate {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
