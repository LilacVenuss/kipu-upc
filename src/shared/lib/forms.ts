import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '@/models'
import { toast } from '@/shared/ui/Toast'
import { isPositive } from './decimal'

export const requerido = (msg = 'Obligatorio') => z.string().trim().min(1, msg)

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
