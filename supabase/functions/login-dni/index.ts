// Público: ingreso con DNI y contraseña + código al correo (doble factor obligatorio).
//  1. Sin `accion`: valida captcha, contraseña y rol; envía un código de 6 dígitos al correo (responde CODIGO_ENVIADO).
//  2. `accion: 'verificar'`: con el código correcto crea la sesión y la marca en sesion_verificada (RLS y quien() lo exigen).
//  `accion: 'reenviar'`: otro código para el mismo intento, cada 60 s, sin reiniciar los intentos.
import { correoCodigoIngreso, enviarCorreo } from '../_shared/correo.ts'
import { admin, correoDe, enmascarar, ok, publico, sesionDe } from '../_shared/db.ts'
import { ApiError, type Body, conClaveSecreta, exigirCaptcha, RE, servir, texto } from '../_shared/http.ts'

const VENCE_MIN = 10
const MAX_INTENTOS = 5
const ESPERA_S = 60

const incorrectos = () => new ApiError('CREDENCIALES', 'DNI o contraseña incorrectos')
const vencido = () => new ApiError('CODIGO_VENCIDO', 'El código venció o se usaron todos los intentos. Vuelve a ingresar con tu DNI y contraseña.')

interface Persona {
  dni: string
  nombres: string
  apellidos: string
  usuario_id: string | null
  /** Destino del código si se fijó uno (cuentas de prueba); si no, el correo de Auth. */
  correo_codigos: string | null
}

async function personaDe(dni: string) {
  if (!RE.documento.test(dni)) return null
  return ok(await admin.from('persona').select('dni, nombres, apellidos, usuario_id, correo_codigos').eq('dni', dni).maybeSingle()) as Persona | null
}

/** Cuenta con la que entra (rol elegido o la única activa). */
async function cuentaDe(dni: string, rol: string | null) {
  const cuentas = ok(await admin.from('cuenta').select('rol, tienda_id, tienda(estado)').eq('dni', dni)) as unknown as {
    rol: string
    tienda_id: string | null
    tienda: { estado: string } | null
  }[]
  const candidatas = cuentas.filter((c) => !rol || c.rol === rol)
  const activas = candidatas.filter((c) => c.rol !== 'ADMIN_NEGOCIO' || c.tienda?.estado === 'ACTIVA')
  if (activas.length === 0) {
    if (candidatas.length) throw new ApiError('TIENDA_INACTIVA', 'La tienda está dada de baja')
    throw incorrectos()
  }
  if (activas.length > 1) throw new ApiError('ELEGIR_ROL', '¿Cómo quieres ingresar?')
  return activas[0]
}

async function hash(usuarioId: string, codigo: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${usuarioId}:${codigo}`))
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Genera y envía un código nuevo; guarda solo su hash. `intentos` se conserva al reenviar. */
async function enviarCodigo(p: Persona & { usuario_id: string }, rol: string, req: Request, reenvio: boolean) {
  const codigo = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0')
  const fila = { usuario_id: p.usuario_id, hash: await hash(p.usuario_id, codigo), rol, expira: new Date(Date.now() + VENCE_MIN * 60_000).toISOString(), enviado_en: new Date().toISOString() }
  ok(reenvio ? await admin.from('codigo_ingreso').update(fila).eq('usuario_id', p.usuario_id) : await admin.from('codigo_ingreso').upsert({ ...fila, intentos: 0 }))
  const correo = p.correo_codigos || (await correoDe(p.usuario_id))
  if (!(await enviarCorreo(correo, correoCodigoIngreso({ nombres: p.nombres, codigo })))) {
    throw new ApiError('CORREO_NO_ENVIADO', 'No pudimos enviar el código a tu correo. Inténtalo en unos minutos.')
  }
  // Las pruebas (clave secreta) no leen el correo: reciben el código
  return { correo: enmascarar(correo), ...(conClaveSecreta(req) ? { codigoPrueba: codigo } : {}) }
}

async function ingresar(b: Body, req: Request) {
  await exigirCaptcha(b, req)
  const dni = texto(b.usuario)
  const password = typeof b.password === 'string' ? b.password : ''
  if (!/^\d{8,12}$/.test(dni) || !password) throw incorrectos()

  const persona = await personaDe(dni)
  if (!persona?.usuario_id) {
    const solicitud = ok(await admin.from('postulacion').select('id').eq('dni', dni).maybeSingle())
    if (solicitud) throw new ApiError('SOLICITUD_PENDIENTE', 'Tu solicitud de negocio aún está en revisión')
    throw incorrectos()
  }

  const { data: s, error } = await publico().auth.signInWithPassword({ email: await correoDe(persona.usuario_id), password })
  // Supabase solo avisa "sin confirmar" si la contraseña es correcta: no revela nada a quien no la sabe
  if (error?.code === 'email_not_confirmed') throw new ApiError('CORREO_SIN_CONFIRMAR', 'Confirma tu correo para ingresar')
  if (error || !s.session) throw incorrectos()
  // Solo servía para comprobar la contraseña: la sesión real se crea al verificar el código
  await admin.auth.admin.signOut(s.session.access_token, 'local')

  const c = await cuentaDe(dni, texto(b.rol) || null)
  const r = await enviarCodigo({ ...persona, usuario_id: persona.usuario_id }, c.rol, req, false)
  throw new ApiError('CODIGO_ENVIADO', `Enviamos un código a ${r.correo}`, { correo: r.correo, ...(r.codigoPrueba ? { codigoPrueba: r.codigoPrueba } : {}) })
}

/** Código pendiente del DNI (null si no hay o la persona no tiene cuenta). */
async function pendiente(dni: string) {
  const persona = await personaDe(dni)
  if (!persona?.usuario_id) return null
  const fila = ok(await admin.from('codigo_ingreso').select('*').eq('usuario_id', persona.usuario_id).maybeSingle())
  return fila ? { persona: { ...persona, usuario_id: persona.usuario_id }, fila } : null
}

async function verificar(b: Body) {
  const p = await pendiente(texto(b.dni))
  if (!p) throw vencido()
  const { persona, fila } = p
  if (new Date(fila.expira) < new Date() || fila.intentos >= MAX_INTENTOS) {
    ok(await admin.from('codigo_ingreso').delete().eq('usuario_id', persona.usuario_id))
    throw vencido()
  }
  const codigo = texto(b.codigo)
  if (!/^\d{6}$/.test(codigo) || (await hash(persona.usuario_id, codigo)) !== fila.hash) {
    ok(await admin.from('codigo_ingreso').update({ intentos: fila.intentos + 1 }).eq('usuario_id', persona.usuario_id))
    const quedan = MAX_INTENTOS - fila.intentos - 1
    if (quedan <= 0) throw vencido()
    throw new ApiError('CODIGO_INVALIDO', 'Código incorrecto', { codigo: `Código incorrecto. Te quedan ${quedan} ${quedan === 1 ? 'intento' : 'intentos'}.` })
  }
  ok(await admin.from('codigo_ingreso').delete().eq('usuario_id', persona.usuario_id))

  // La tienda pudo darse de baja mientras tanto
  const c = await cuentaDe(persona.dni, fila.rol)
  // Sesión sin contraseña: enlace mágico generado (no se envía) y canjeado aquí mismo
  const { data: enlace, error: e1 } = await admin.auth.admin.generateLink({ type: 'magiclink', email: await correoDe(persona.usuario_id) })
  if (e1) throw e1
  const { data: s, error: e2 } = await publico().auth.verifyOtp({ token_hash: enlace.properties.hashed_token, type: 'magiclink' })
  if (e2 || !s.session) throw e2 ?? new Error('verifyOtp sin sesión')
  ok(await admin.from('sesion_verificada').insert({ sesion_id: sesionDe(s.session.access_token) }))

  return {
    access_token: s.session.access_token,
    refresh_token: s.session.refresh_token,
    sesion: {
      usuarioId: persona.usuario_id,
      nombre: `${persona.nombres} ${persona.apellidos}`,
      rol: c.rol,
      tiendaId: c.tienda_id ?? undefined,
      token: s.session.access_token,
    },
  }
}

async function reenviar(b: Body, req: Request) {
  const p = await pendiente(texto(b.dni))
  if (!p || new Date(p.fila.expira) < new Date() || p.fila.intentos >= MAX_INTENTOS) throw vencido()
  if (Date.now() - new Date(p.fila.enviado_en).getTime() < ESPERA_S * 1000) {
    throw new ApiError('ESPERA', 'Ya enviamos un código hace poco. Espera un minuto antes de pedir otro.')
  }
  return enviarCodigo(p.persona, p.fila.rol, req, true)
}

servir((b, req) => (b.accion === 'verificar' ? verificar(b) : b.accion === 'reenviar' ? reenviar(b, req) : ingresar(b, req)))
