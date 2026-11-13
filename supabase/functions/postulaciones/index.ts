// Solicitudes de registro de negocio.
//   enviar  (público): guarda la solicitud. Si la persona no tiene cuenta crea su usuario de Auth (aún sin roles);
//                      si ya es cliente, su contraseña actual prueba que el DNI es suyo.
//   aceptar (Admin Sistema): tienda + persona + cuentas de negocio y cliente; correo de aprobación al responsable.
//   denegar (Admin Sistema): borra la solicitud y el usuario creado al enviarla; correo de rechazo con el motivo que escribió.
// La lista y el detalle se leen directo de la tabla (RLS: solo el Admin Sistema).
import { correoAceptada, correoDenegada, enviarCorreo } from '../_shared/correo.ts'
import { admin, correoDe, crearUsuario, exigirCorreoLibre, exigirSistema, ok, publico, tiendaConAdmin } from '../_shared/db.ts'
import { ApiError, type Body, exigir, exigirCaptcha, id as idValido, noEncontrado, RE, servir, texto } from '../_shared/http.ts'

async function enviar(b: Body) {
  const v = {
    nombres: texto(b.nombres),
    apellidos: texto(b.apellidos),
    dni: texto(b.dni),
    correo: texto(b.correo).toLowerCase(),
    celular: texto(b.celular),
    negocio: texto(b.negocio),
    ruc: texto(b.ruc) || null,
    rubro: texto(b.rubro),
    ciudad: texto(b.ciudad),
    distrito: texto(b.distrito),
    direccion: texto(b.direccion),
  }
  const password = typeof b.password === 'string' ? b.password : ''
  exigir(v.nombres.length >= 2, 'nombres', 'Nombre muy corto')
  exigir(v.apellidos.length >= 2, 'apellidos', 'Apellido muy corto')
  exigir(RE.dni8.test(v.dni), 'dni', 'DNI de 8 dígitos')
  exigir(RE.correo.test(v.correo), 'correo', 'Correo no válido')
  exigir(RE.celular.test(v.celular), 'celular', 'Celular de 9 dígitos que empiece con 9')
  exigir(!!v.negocio, 'negocio', 'Ingresa el nombre de tu negocio')
  exigir(!v.ruc || RE.ruc.test(v.ruc), 'ruc', 'RUC de 11 dígitos')
  exigir(!!v.rubro, 'rubro', 'Selecciona un rubro')
  exigir(!!v.ciudad, 'ciudad', 'Selecciona tu ciudad')
  exigir(!!v.distrito, 'distrito', 'Indica tu distrito')
  exigir(!!v.direccion, 'direccion', 'Ingresa la dirección de tu negocio')
  exigir(password.length >= 6, 'password', 'Mínimo 6 caracteres')

  const esAdmin = ok(await admin.from('cuenta').select('dni').eq('dni', v.dni).eq('rol', 'ADMIN_NEGOCIO').maybeSingle())
  if (esAdmin) throw new ApiError('DNI_REGISTRADO', 'DNI ya registrado', { dni: 'Este DNI ya administra una tienda' })
  const pendiente = ok(await admin.from('postulacion').select('id').eq('dni', v.dni).maybeSingle())
  if (pendiente) throw new ApiError('SOLICITUD_PENDIENTE', 'Ya hay una solicitud en revisión', { dni: 'Ya hay una solicitud en revisión con este DNI' })
  await exigirCorreoLibre(v.correo, v.dni)

  const persona = ok(await admin.from('persona').select('usuario_id').eq('dni', v.dni).maybeSingle())
  let usuarioId: string | null = null
  if (persona?.usuario_id) {
    // Ya tiene cuenta: una sola contraseña por persona, debe ingresar la actual
    const { error } = await publico().auth.signInWithPassword({ email: await correoDe(persona.usuario_id), password })
    if (error) throw new ApiError('PASSWORD_ACTUAL', 'Ingresa tu contraseña actual', { password: 'Ya tienes cuenta en Kipu: ingresa tu contraseña actual' })
  } else {
    usuarioId = await crearUsuario(v.correo, password)
  }

  const r = await admin.from('postulacion').insert({ ...v, usuario_id: usuarioId })
  if (r.error) {
    if (usuarioId) await admin.auth.admin.deleteUser(usuarioId)
    throw r.error
  }
}

async function aceptar(id: string) {
  // Se lee antes: aceptar_postulacion borra la solicitud
  const p = ok(await admin.from('postulacion').select('nombres, negocio, correo').eq('id', id).maybeSingle())
  if (!p) throw noEncontrado()
  const { data, error } = await admin.rpc('aceptar_postulacion', { pid: id })
  if (error) {
    if (error.message.startsWith('NO_ENCONTRADO')) throw noEncontrado()
    if (error.message.startsWith('USUARIO_EXISTE')) throw new ApiError('USUARIO_EXISTE', 'Este DNI ya administra una tienda')
    throw error
  }
  await enviarCorreo(p.correo, correoAceptada(p))
  return tiendaConAdmin(data as string)
}

async function denegar(id: string, motivo: string) {
  exigir(motivo.length >= 10 && motivo.length <= 500, 'motivo', 'Explica el motivo en 10 a 500 caracteres')
  const p = ok(await admin.from('postulacion').select('usuario_id, nombres, negocio, correo').eq('id', id).maybeSingle())
  if (!p) throw noEncontrado()
  ok(await admin.from('postulacion').delete().eq('id', id))
  // El usuario creado al enviarla ya no sirve (si nadie lo usa como persona)
  if (p.usuario_id) {
    const enUso = ok(await admin.from('persona').select('dni').eq('usuario_id', p.usuario_id).maybeSingle())
    if (!enUso) await admin.auth.admin.deleteUser(p.usuario_id)
  }
  await enviarCorreo(p.correo, correoDenegada({ ...p, motivo }))
}

servir(async (b, req) => {
  if (b.accion === 'enviar') {
    await exigirCaptcha(b, req)
    return enviar(b)
  }
  await exigirSistema(req)
  const id = idValido(b.id)
  if (b.accion === 'aceptar') return aceptar(id)
  if (b.accion === 'denegar') return denegar(id, texto(b.motivo))
  throw new ApiError('ACCION', 'Acción no válida')
})
