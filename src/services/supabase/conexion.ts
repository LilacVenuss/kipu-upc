import { createClient, FunctionsHttpError, type PostgrestError } from '@supabase/supabase-js'
import { ApiError } from '@/models'

const url = import.meta.env.VITE_SUPABASE_URL
const clave = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !clave) throw new Error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local')

// La sesión de Supabase vive en sessionStorage, igual que la de la app: se cierra con la pestaña.
// detectSessionInUrl abre la sesión del enlace de recuperación de contraseña (/restablecer).
export const supabase = createClient(url, clave, {
  auth: { storage: sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

export const noEncontrado = () => new ApiError('NO_ENCONTRADO', 'No encontrado')

/**
 * Resultado de una consulta: el dato o un ApiError. Sin tipos generados de la base, cada llamada
 * indica la forma de la fila (FilaCliente, FilaItem…); por defecto es un objeto con columnas sueltas.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function q<T = Record<string, any>>(consulta: PromiseLike<{ data: unknown; error: PostgrestError | null }>): Promise<T> {
  const { data, error } = await consulta
  if (error) {
    console.error(error)
    throw new ApiError('ERROR', 'No se pudo completar la operación. Intenta de nuevo.')
  }
  if (data === null) throw noEncontrado()
  return data as T
}

/** Llama a una Edge Function; sus errores ({ code, message, fieldErrors }) llegan como ApiError. */
export async function invocar<T>(funcion: string, body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke(funcion, { body })
  if (!error) return data as T
  const info = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
  if (info?.code) throw new ApiError(info.code, info.message, info.fieldErrors)
  throw new ApiError('RED', 'No se pudo conectar. Revisa tu internet e intenta de nuevo.')
}
