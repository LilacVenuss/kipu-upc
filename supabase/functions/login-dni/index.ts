// Público: ingreso con DNI y contraseña. Busca el correo de la persona, inicia sesión en Auth y elige el rol.
import { admin, correoDe, ok, publico } from '../_shared/db.ts'
import { ApiError, exigirCaptcha, servir, texto } from '../_shared/http.ts'

const incorrectos = () => new ApiError('CREDENCIALES', 'DNI o contraseña incorrectos')

servir(async (b, req) => {
  await exigirCaptcha(b, req)
  const dni = texto(b.usuario)
  const password = typeof b.password === 'string' ? b.password : ''
  const rol = texto(b.rol) || null
  if (!/^\d{8,12}$/.test(dni) || !password) throw incorrectos()

  const persona = ok(await admin.from('persona').select('dni, nombres, apellidos, usuario_id').eq('dni', dni).maybeSingle())
  if (!persona?.usuario_id) {
    const solicitud = ok(await admin.from('postulacion').select('id').eq('dni', dni).maybeSingle())
    if (solicitud) throw new ApiError('SOLICITUD_PENDIENTE', 'Tu solicitud de negocio aún está en revisión')
    throw incorrectos()
  }

  const { data: s, error } = await publico().auth.signInWithPassword({ email: await correoDe(persona.usuario_id), password })
  // Supabase solo avisa "sin confirmar" si la contraseña es correcta: no revela nada a quien no la sabe
  if (error?.code === 'email_not_confirmed') throw new ApiError('CORREO_SIN_CONFIRMAR', 'Confirma tu correo para ingresar')
  if (error || !s.session) throw incorrectos()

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

  const c = activas[0]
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
})
