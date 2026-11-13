// Público: "Registrarme como cliente". Crea el usuario de Auth sin confirmar (Supabase envía al correo un código de 6 dígitos),
// la persona y su cuenta de cliente. No puede ingresar hasta confirmar el correo con `accion: 'verificar'`.
import { admin, enmascarar, exigirCorreoLibre, ok, publico } from '../_shared/db.ts'
import { ApiError, type Body, exigir, exigirCaptcha, mayorDeEdad, RE, servir, texto } from '../_shared/http.ts'

const malCodigo = () => new ApiError('CODIGO_INVALIDO', 'Código incorrecto o vencido', { codigo: 'El código es incorrecto o ya venció. Revisa el correo o pide uno nuevo.' })
const espera = () => new ApiError('ESPERA', 'Ya enviamos un código hace poco. Espera un minuto antes de pedir otro.')

/** Usuario de Auth del DNI, para verificar o reenviar el código. */
async function usuarioDe(dni: string) {
  const persona = RE.documento.test(dni) ? ok(await admin.from('persona').select('usuario_id').eq('dni', dni).maybeSingle()) : null
  if (!persona?.usuario_id) throw new ApiError('SIN_CUENTA', 'DNI sin cuenta', { dni: 'Este DNI no tiene una cuenta en Kipu' })
  const { data } = await admin.auth.admin.getUserById(persona.usuario_id)
  if (!data.user?.email) throw new Error(`Usuario ${persona.usuario_id} sin correo`)
  return { ...data.user, email: data.user.email }
}

async function crear(b: Body, req: Request) {
  await exigirCaptcha(b, req)
  const dni = texto(b.dni)
  const nombres = texto(b.nombres)
  const apellidos = texto(b.apellidos)
  const fechaNacimiento = texto(b.fechaNacimiento)
  const correo = texto(b.correo).toLowerCase()
  const celular = texto(b.celular)
  const password = typeof b.password === 'string' ? b.password : ''
  exigir(RE.dni8.test(dni), 'dni', 'DNI de 8 dígitos')
  exigir(nombres.length >= 2, 'nombres', 'Nombre muy corto')
  exigir(apellidos.length >= 2, 'apellidos', 'Apellido muy corto')
  exigir(mayorDeEdad(fechaNacimiento), 'fechaNacimiento', 'Debes ser mayor de 18 años')
  exigir(RE.correo.test(correo), 'correo', 'Correo no válido')
  exigir(RE.celular.test(celular), 'celular', 'Celular de 9 dígitos que empiece con 9')
  exigir(password.length >= 6, 'password', 'Mínimo 6 caracteres')

  const persona = ok(await admin.from('persona').select('dni, usuario_id').eq('dni', dni).maybeSingle())
  if (persona?.usuario_id) {
    const { data } = await admin.auth.admin.getUserById(persona.usuario_id)
    if (data.user?.email_confirmed_at) throw new ApiError('DNI_REGISTRADO', 'DNI ya registrado', { dni: 'Este DNI ya tiene una cuenta en Kipu' })
    // Se registró antes y nunca confirmó el correo: empieza de nuevo (persona.usuario_id queda en null por la llave foránea)
    // ponytail: solo se libera el mismo DNI; un correo sin confirmar de otro DNI sigue ocupado hasta que lo borre el admin
    await admin.auth.admin.deleteUser(persona.usuario_id)
  }
  const solicitud = ok(await admin.from('postulacion').select('id').eq('dni', dni).maybeSingle())
  if (solicitud) throw new ApiError('SOLICITUD_PENDIENTE', 'Solicitud en revisión', { dni: 'Tienes una solicitud de negocio en revisión: espera su respuesta' })
  await exigirCorreoLibre(correo, dni)

  // signUp (y no admin.createUser) para que Supabase envíe el correo de confirmación con el código
  const { data, error } = await publico().auth.signUp({ email: correo, password })
  if (error) {
    if (error.status === 429) throw new ApiError('ESPERA', 'Hay muchos registros en este momento. Inténtalo en unos minutos.')
    if (error.code === 'weak_password') throw new ApiError('PASSWORD_DEBIL', 'Contraseña no válida', { password: 'Usa al menos 6 caracteres' })
    throw error
  }
  // Supabase no da error si el correo ya existe en Auth: devuelve un usuario sin identidades y no envía nada
  if (!data.user || data.user.identities?.length === 0) throw new ApiError('CORREO_REGISTRADO', 'Correo ya registrado', { correo: 'Este correo ya está registrado' })

  const usuarioId = data.user.id
  try {
    // Si una tienda ya lo había registrado, sus datos propios reemplazan a los que anotó la tienda
    const datos = { usuario_id: usuarioId, nombres, apellidos, fecha_nacimiento: fechaNacimiento, correo, celular }
    ok(persona ? await admin.from('persona').update(datos).eq('dni', dni) : await admin.from('persona').insert({ dni, ...datos }))
    // Puede existir de un registro anterior sin confirmar
    ok(await admin.from('cuenta').upsert({ dni, rol: 'CLIENTE' }, { onConflict: 'dni,rol', ignoreDuplicates: true }))
  } catch (e) {
    // Sin persona no hay cuenta: se borra el usuario para que pueda intentarlo de nuevo
    await admin.auth.admin.deleteUser(usuarioId)
    throw e
  }
  return { correo: enmascarar(correo) }
}

async function verificar(b: Body) {
  const u = await usuarioDe(texto(b.dni))
  if (u.email_confirmed_at) return { ok: true }
  const codigo = texto(b.codigo)
  if (!/^\d{6}$/.test(codigo)) throw malCodigo()
  const { error } = await publico().auth.verifyOtp({ email: u.email, token: codigo, type: 'email' })
  if (error) {
    if (error.status === 429) throw new ApiError('ESPERA', 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.')
    throw malCodigo()
  }
  return { ok: true }
}

async function reenviar(b: Body) {
  const u = await usuarioDe(texto(b.dni))
  if (u.email_confirmed_at) throw new ApiError('YA_CONFIRMADO', 'Tu correo ya está confirmado. Ya puedes ingresar con tu DNI.')
  const { error } = await publico().auth.resend({ type: 'signup', email: u.email })
  if (error) {
    if (error.status === 429) throw espera()
    console.error('resend', error.status, error.message)
    throw new ApiError('CORREO_NO_ENVIADO', 'No pudimos enviar el código. Inténtalo más tarde.')
  }
  return { correo: enmascarar(u.email) }
}

servir((b, req) => (b.accion === 'verificar' ? verificar(b) : b.accion === 'reenviar' ? reenviar(b) : crear(b, req)))
