import Decimal from 'decimal.js'
import type { Money } from '@/models'

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP })

export { Decimal }

export function toMoney(value: Decimal.Value): Money {
  return new Decimal(value).toFixed(2)
}

export function sumMoney(values: Money[]): Money {
  return toMoney(values.reduce((acc, v) => acc.plus(v), new Decimal(0)))
}

export function mulMoney(value: Money, qty: number): Money {
  return toMoney(new Decimal(value).times(qty))
}

export function gtMoney(a: Money, b: Money): boolean {
  return new Decimal(a).greaterThan(b)
}

export function isPositive(value: string): boolean {
  try {
    return new Decimal(value).greaterThan(0)
  } catch {
    return false
  }
}

/** Fracción usada / límite, acotada entre 0 y 1. Solo para la barra visual. */
export function ratio(part: Money, whole: Money): number {
  const w = new Decimal(whole)
  if (w.lessThanOrEqualTo(0)) return 0
  return Math.min(1, Math.max(0, new Decimal(part).dividedBy(w).toNumber()))
}
