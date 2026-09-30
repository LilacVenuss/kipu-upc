import { z } from 'zod'
import { requerido } from '@/shared/lib/forms'

/** Validaciones comunes a los formularios de registro. Todos los campos son obligatorios salvo el RUC. */
export const dni = requerido('Ingresa tu DNI').regex(/^\d{8}$/, 'DNI de 8 dígitos')
export const nombres = requerido('Ingresa tus nombres').min(2, 'Nombre muy corto')
export const apellidos = requerido('Ingresa tus apellidos').min(2, 'Apellido muy corto')
export const correo = requerido('Ingresa tu correo').regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Correo no válido')
export const celular = requerido('Ingresa tu número de celular').regex(/^9\d{8}$/, 'Celular de 9 dígitos que empiece con 9')
export const password = requerido('Crea una contraseña').min(6, 'Mínimo 6 caracteres')
export const captcha = z.boolean().refine((v) => v, 'Marca "No soy un robot"')

/** RUC opcional: vacío o 11 dígitos. */
export const rucOpcional = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d{11}$/.test(v), 'RUC de 11 dígitos')

/** Edad mínima para registrarse como cliente (compras a crédito). */
export const EDAD_MINIMA = 18

/** Fecha (AAAA-MM-DD) de hoy menos `anios` años, para el máximo del selector. */
export function haceAnios(anios: number): string {
  const d = new Date()
  d.setFullYear(d.getFullYear() - anios)
  // Fecha local (toISOString usaría UTC y podría correrse un día)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const fechaNacimiento = requerido('Ingresa tu fecha de nacimiento')
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha no válida')
  .refine((v) => v <= haceAnios(EDAD_MINIMA), `Debes ser mayor de ${EDAD_MINIMA} años`)
  .refine((v) => v >= '1900-01-01', 'Fecha no válida')
