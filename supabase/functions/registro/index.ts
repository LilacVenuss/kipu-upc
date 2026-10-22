// Público: "Registrarme como cliente". Crea el usuario de Auth (correo real), la persona y su cuenta de cliente.
import { admin, crearUsuario, exigirCorreoLibre, ok } from '../_shared/db.ts'
import { ApiError, exigir, mayorDeEdad, RE, servir, texto } from '../_shared/http.ts'

servir(async (b) => {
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
  if (persona?.usuario_id) throw new ApiError('DNI_REGISTRADO', 'DNI ya registrado', { dni: 'Este DNI ya tiene una cuenta en Kipu' })
  const solicitud = ok(await admin.from('postulacion').select('id').eq('dni', dni).maybeSingle())
  if (solicitud) throw new ApiError('SOLICITUD_PENDIENTE', 'Solicitud en revisión', { dni: 'Tienes una solicitud de negocio en revisión: espera su respuesta' })
  await exigirCorreoLibre(correo, dni)

  const usuarioId = await crearUsuario(correo, password)
  try {
    // Si una tienda ya lo había registrado, sus datos propios reemplazan a los que anotó la tienda
    const datos = { usuario_id: usuarioId, nombres, apellidos, fecha_nacimiento: fechaNacimiento, correo, celular }
    ok(persona ? await admin.from('persona').update(datos).eq('dni', dni) : await admin.from('persona').insert({ dni, ...datos }))
    ok(await admin.from('cuenta').insert({ dni, rol: 'CLIENTE' }))
  } catch (e) {
    // Sin persona no hay cuenta: se borra el usuario para que pueda intentarlo de nuevo
    await admin.auth.admin.deleteUser(usuarioId)
    throw e
  }
})
