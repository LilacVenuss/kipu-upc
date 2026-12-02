/** Clientes de Supabase y reglas de cuentas compartidas por las Edge Functions. */
import { createClient } from 'npm:@supabase/supabase-js@2'
import { ApiError } from './http.ts'

const url = Deno.env.get('SUPABASE_URL')!
const sinSesion = { auth: { persistSession: false, autoRefreshToken: false } }

/** service_role: salta RLS. Solo existe dentro de las funciones. */
export const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, sinSesion)

/** Cliente con la clave pública, para iniciar sesión en nombre de la persona. */
export const publico = () => createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, sinSesion)

/** Lanza el error de Supabase como 500 (no son errores de la persona). */
export function ok<T>(r: { data: T; error: unknown }): T {
  if (r.error) throw r.error
  return r.data
}

/** `session_id` de un token de Auth (sin validar la firma: quien llama ya lo validó). */
export function sesionDe(jwt: string): string {
  const b64 = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='))).session_id
}

/** Persona que llama a la función (por el token de su sesión) con sus roles. */
export async function quien(req: Request) {
  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  const { data } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } }
  const expirada = () => new ApiError('NO_AUTORIZADO', 'Tu sesión expiró. Vuelve a ingresar.', undefined, 401)
  if (!data.user) throw expirada()
  // Solo sesiones que pasaron por el código del correo (login-dni); getUser ya validó la firma del token
  const verificada = ok(await admin.from('sesion_verificada').select('sesion_id').eq('sesion_id', sesionDe(jwt!)).maybeSingle())
  if (!verificada) throw expirada()
  const persona = ok(await admin.from('persona').select('dni, nombres, apellidos').eq('usuario_id', data.user.id).maybeSingle())
  if (!persona) throw new ApiError('NO_AUTORIZADO', 'Tu sesión expiró. Vuelve a ingresar.', undefined, 401)
  const cuentas = ok(await admin.from('cuenta').select('rol, tienda_id, tienda(estado)').eq('dni', persona.dni)) as unknown as {
    rol: string
    tienda_id: string | null
    tienda: { estado: string } | null
  }[]
  return { usuarioId: data.user.id, persona, cuentas }
}

export async function exigirSistema(req: Request) {
  const q = await quien(req)
  if (!q.cuentas.some((c) => c.rol === 'ADMIN_SISTEMA')) throw new ApiError('PROHIBIDO', 'No tienes permiso', undefined, 403)
  return q
}

/** Tienda activa que administra quien llama. */
export async function exigirTienda(req: Request) {
  const q = await quien(req)
  const c = q.cuentas.find((x) => x.rol === 'ADMIN_NEGOCIO')
  if (!c?.tienda_id) throw new ApiError('PROHIBIDO', 'No tienes permiso', undefined, 403)
  if (c.tienda?.estado !== 'ACTIVA') throw new ApiError('TIENDA_INACTIVA', 'La tienda está dada de baja', undefined, 403)
  return { ...q, tiendaId: c.tienda_id }
}

/** r***a@gmail.com: confirma a dónde llegó un correo sin mostrar la dirección completa. */
export function enmascarar(correo: string) {
  const [u, dominio] = correo.split('@')
  return `${u[0]}***${u.length > 1 ? u[u.length - 1] : ''}@${dominio}`
}

/** Correo del usuario de Auth de una persona. */
export async function correoDe(usuarioId: string) {
  const { data } = await admin.auth.admin.getUserById(usuarioId)
  if (!data.user?.email) throw new Error(`Usuario ${usuarioId} sin correo`)
  return data.user.email
}

// ilike compara sin mayúsculas; se escapan sus comodines (% y _), que pueden aparecer en un correo
const igualSinMayusculas = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`)

/** Un correo pertenece a un solo DNI (personas y solicitudes pendientes). */
export async function exigirCorreoLibre(correo: string, dni: string) {
  const patron = igualSinMayusculas(correo)
  const enPersona = ok(await admin.from('persona').select('dni').ilike('correo', patron).neq('dni', dni).limit(1))
  const enSolicitud = ok(await admin.from('postulacion').select('dni').ilike('correo', patron).neq('dni', dni).limit(1))
  if (enPersona.length || enSolicitud.length) throw new ApiError('CORREO_REGISTRADO', 'Correo ya registrado', { correo: 'Este correo ya está registrado con otro DNI' })
}

/** Tienda con la forma que espera el front (`Tienda` en src/models). */
export async function tiendaConAdmin(id: string) {
  const t = ok(await admin.from('tienda').select('*, cuenta(dni, rol)').eq('id', id).single()) as Record<string, unknown> & { cuenta: { dni: string; rol: string }[] }
  const sinNull = (v: unknown) => (v ?? undefined) as string | undefined
  return {
    id: t.id,
    nombre: t.nombre,
    rubro: t.rubro,
    ruc: sinNull(t.ruc),
    correo: sinNull(t.correo),
    ciudad: sinNull(t.ciudad),
    distrito: sinNull(t.distrito),
    direccion: sinNull(t.direccion),
    telefono: sinNull(t.telefono),
    estado: t.estado,
    adminUsuario: t.cuenta.find((c) => c.rol === 'ADMIN_NEGOCIO')?.dni ?? '',
  }
}

/** Crea el usuario de Auth (ya confirmado: el correo lo escribió la persona en el formulario). */
export async function crearUsuario(correo: string, password: string) {
  const { data, error } = await admin.auth.admin.createUser({ email: correo, password, email_confirm: true })
  if (error) {
    if (/already|registered|exists/i.test(error.message)) throw new ApiError('CORREO_REGISTRADO', 'Correo ya registrado', { correo: 'Este correo ya está registrado' })
    if (/password/i.test(error.message)) throw new ApiError('PASSWORD_DEBIL', 'Contraseña no válida', { password: 'Usa al menos 6 caracteres' })
    throw error
  }
  return data.user.id
}
