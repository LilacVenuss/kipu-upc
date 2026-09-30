import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '@/models'
import { toast } from '@/shared/ui/Toast'
import { isPositive } from './decimal'

export const requerido = (msg = 'Obligatorio') => z.string().trim().min(1, msg)

/** Edad mínima de un cliente (compras a crédito). */
export const EDAD_MINIMA = 18

/** Fecha local (AAAA-MM-DD) de hoy menos `anios` años. */
export function haceAnios(anios: number): string {
  const d = new Date()
  d.setFullYear(d.getFullYear() - anios)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const fechaNacimiento = (msg = 'Ingresa la fecha de nacimiento') =>
  requerido(msg)
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida')
    .refine((v) => v <= haceAnios(EDAD_MINIMA), `Debe ser mayor de ${EDAD_MINIMA} años`)
    .refine((v) => v >= '1900-01-01', 'Fecha no válida')

/** Monto > 0 con máximo 2 decimales. */
export const montoPositivo = requerido().regex(/^\d+(\.\d{1,2})?$/, 'Monto con hasta 2 decimales').refine(isPositive, 'Debe ser mayor a 0')

/** Tasa > 0; admite 7 o más decimales. */
export const tasaPositiva = requerido().regex(/^\d+(\.\d+)?$/, 'Solo números').refine(isPositive, 'Debe ser mayor a 0')

export const entero = (min: number, msg: string) => requerido().regex(/^\d+$/, 'Solo enteros').refine((v) => Number(v) >= min, msg)

/** Rellena una tasa a mínimo 7 decimales sin redondear. */
export function padRate(v: string): string {
  const [int, dec = ''] = v.trim().split('.')
  return `${int}.${dec.padEnd(7, '0')}`
}

export function padMoney(v: string): string {
  const [int, dec = ''] = v.trim().split('.')
  return `${int}.${dec.padEnd(2, '0')}`
}

/** Lleva errores del servicio a sus campos; el resto va a un toast. */
export function applyApiError<T extends FieldValues>(err: unknown, setError?: UseFormSetError<T>) {
  if (err instanceof ApiError && err.fieldErrors && setError) {
    let first = true
    for (const [field, message] of Object.entries(err.fieldErrors)) {
      setError(field as Path<T>, { message }, { shouldFocus: first })
      first = false
    }
    return
  }
  toast.error(err instanceof Error ? err.message : 'Ocurrió un error')
}
