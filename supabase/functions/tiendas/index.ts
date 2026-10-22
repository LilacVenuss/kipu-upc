// Admin Sistema: cambiar el acceso del administrador de una tienda (DNI y/o contraseña).
// Una contraseña por persona: cambiarla afecta también su cuenta de cliente.
// El nuevo administrador debe tener ya su cuenta en Kipu (se registró como cliente).
import { admin, exigirSistema, ok, tiendaConAdmin } from '../_shared/db.ts'
import { ApiError, exigir, id, servir, texto } from '../_shared/http.ts'

servir(async (b, req) => {
  await exigirSistema(req)
  if (b.accion !== 'credenciales') throw new ApiError('ACCION', 'Acción no válida')
  const tiendaId = id(b.tiendaId)
  const dni = texto(b.usuario)
  const password = typeof b.password === 'string' ? b.password : ''
  exigir(/^\d{8}$/.test(dni), 'usuario', 'DNI de 8 dígitos')
  exigir(!password || password.length >= 6, 'password', 'Mínimo 6 caracteres')

  const actual = ok(await admin.from('cuenta').select('dni').eq('tienda_id', tiendaId).eq('rol', 'ADMIN_NEGOCIO').maybeSingle())
  const persona = ok(await admin.from('persona').select('usuario_id').eq('dni', dni).maybeSingle())
  if (!persona?.usuario_id) throw new ApiError('SIN_CUENTA', 'Sin cuenta', { usuario: 'Esta persona debe crear primero su cuenta en Kipu' })

  if (actual?.dni !== dni) {
    const yaAdmin = ok(await admin.from('cuenta').select('dni').eq('dni', dni).eq('rol', 'ADMIN_NEGOCIO').maybeSingle())
    if (yaAdmin) throw new ApiError('USUARIO_EXISTE', 'DNI ya registrado', { usuario: 'Este DNI ya administra una tienda' })
    if (actual) ok(await admin.from('cuenta').delete().eq('dni', actual.dni).eq('rol', 'ADMIN_NEGOCIO'))
    ok(await admin.from('cuenta').insert({ dni, rol: 'ADMIN_NEGOCIO', tienda_id: tiendaId }))
    ok(await admin.from('cuenta').upsert({ dni, rol: 'CLIENTE' }, { ignoreDuplicates: true }))
  }
  if (password) {
    const { error } = await admin.auth.admin.updateUserById(persona.usuario_id, { password })
    if (error) throw error
  }
  return tiendaConAdmin(tiendaId)
})
