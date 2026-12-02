import { z } from 'zod'
import { fechaNacimiento as fechaNacimientoBase, requerido } from '@/shared/lib/forms'

/** Validaciones comunes a los formularios de registro. Todos los campos son obligatorios salvo el RUC. */
export const dni = requerido('Ingresa tu DNI').regex(/^\d{8}$/, 'DNI de 8 dígitos')
export const nombres = requerido('Ingresa tus nombres').min(2, 'Nombre muy corto')
export const apellidos = requerido('Ingresa tus apellidos').min(2, 'Apellido muy corto')
export const correo = requerido('Ingresa tu correo').regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Correo no válido')
export const celular = requerido('Ingresa tu número de celular').regex(/^9\d{8}$/, 'Celular de 9 dígitos que empiece con 9')
export const password = requerido('Crea una contraseña').min(6, 'Mínimo 6 caracteres')
/** Token del captcha (Turnstile): vacío hasta que el widget verifica. */
export const captcha = z.string().min(1, 'Estamos verificando que no eres un robot. Espera un momento y vuelve a intentarlo.')
export const terminos = z.boolean().refine((v) => v, 'Debes aceptar los Términos y Condiciones y la Política de Privacidad')

/** RUC opcional: vacío o 11 dígitos. */
export const rucOpcional = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d{11}$/.test(v), 'RUC de 11 dígitos')

export { EDAD_MINIMA, haceAnios } from '@/shared/lib/forms'
export const fechaNacimiento = fechaNacimientoBase('Ingresa tu fecha de nacimiento')
