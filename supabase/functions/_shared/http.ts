/** Respuestas JSON con CORS y errores con el mismo formato que `ApiError` del front: { code, message, fieldErrors }. */

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public fieldErrors?: Record<string, string>,
    public status = 400,
  ) {
    super(message)
  }
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// deno-lint-ignore no-explicit-any
export type Body = Record<string, any>

export function servir(fn: (body: Body, req: Request) => Promise<unknown>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    try {
      const body = (await req.json().catch(() => ({}))) as Body
      return Response.json((await fn(body, req)) ?? { ok: true }, { headers: cors })
    } catch (e) {
      if (e instanceof ApiError) return Response.json({ code: e.code, message: e.message, fieldErrors: e.fieldErrors }, { status: e.status, headers: cors })
      console.error(e)
      return Response.json({ code: 'ERROR', message: 'Ocurrió un error inesperado. Intenta de nuevo.' }, { status: 500, headers: cors })
    }
  })
}

export const noEncontrado = () => new ApiError('NO_ENCONTRADO', 'No encontrado', undefined, 404)

/** Llamada con la clave secreta (solo scripts/probar-funciones.ts). El gateway solo acepta las claves sb_ en `apikey` y lo reenvía. */
export const conClaveSecreta = (req: Request) => req.headers.get('apikey') === Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

/**
 * Captcha (Cloudflare Turnstile): valida con el secreto `TURNSTILE_SECRET` el token que el widget dio al front (`b.captcha`).
 * Cada token sirve una sola vez. Las llamadas con la clave secreta (scripts/probar-funciones.ts) no lo necesitan:
 * en las funciones SUPABASE_SERVICE_ROLE_KEY es la clave nueva `sb_secret_…`, no la JWT "legacy".
 */
export async function exigirCaptcha(b: Body, req: Request) {
  if (conClaveSecreta(req)) return
  // Sin fieldErrors a propósito: el front lo muestra como aviso; bajo el widget se borraría al llegar el token nuevo
  const falla = () => new ApiError('CAPTCHA', 'No pudimos verificar que no eres un robot. Espera un momento y vuelve a intentarlo.')
  const token = texto(b.captcha)
  if (!token) throw falla()
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: Deno.env.get('TURNSTILE_SECRET') ?? '', response: token }),
  })
  const res = (await r.json().catch(() => ({}))) as { success?: boolean; 'error-codes'?: string[] }
  if (!res.success) {
    console.warn('captcha', res['error-codes'])
    throw falla()
  }
}

/** Id recibido del front: si no tiene forma de uuid, no existe (evita errores de la base). */
export function id(v: unknown) {
  const s = texto(v)
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) throw noEncontrado()
  return s
}

/** Fecha de hoy en Perú (YYYY-MM-DD): el servidor corre en UTC. */
export const hoyLima = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date())

/* ---------- Validación (el front ya valida; aquí no se confía en él) ---------- */

export const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export function exigir(cond: boolean, campo: string, mensaje: string) {
  if (!cond) throw new ApiError('DATOS_INVALIDOS', mensaje, { [campo]: mensaje })
}

export const RE = {
  dni8: /^\d{8}$/,
  documento: /^\d{8,12}$/,
  correo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  celular: /^9\d{8}$/,
  ruc: /^\d{11}$/,
  fecha: /^\d{4}-\d{2}-\d{2}$/,
  telefono: /^\d{6,12}$/,
}

/** Mayor de 18 años a la fecha de hoy. */
export function mayorDeEdad(fecha: string) {
  const [y, m, d] = hoyLima().split('-').map(Number)
  const limite = `${y - 18}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return RE.fecha.test(fecha) && fecha >= '1900-01-01' && fecha <= limite
}
