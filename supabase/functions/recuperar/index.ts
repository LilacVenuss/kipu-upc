// Público: "¿Olvidaste tu contraseña?". Con el DNI busca el correo real y Supabase envía el enlace.
import { admin, correoDe, ok, publico } from '../_shared/db.ts'
import { ApiError, servir, texto } from '../_shared/http.ts'

/** r***a@gmail.com: confirma a dónde llegó sin mostrar el correo completo. */
function enmascarar(correo: string) {
  const [u, dominio] = correo.split('@')
  return `${u[0]}***${u.length > 1 ? u[u.length - 1] : ''}@${dominio}`
}

servir(async (b) => {
  const dni = texto(b.dni)
  const redirectTo = texto(b.redirectTo) || undefined
  const persona = /^\d{8,12}$/.test(dni) ? ok(await admin.from('persona').select('usuario_id').eq('dni', dni).maybeSingle()) : null
  if (!persona?.usuario_id) throw new ApiError('SIN_CUENTA', 'DNI sin cuenta', { dni: 'Este DNI no tiene una cuenta en Kipu' })

  const correo = await correoDe(persona.usuario_id)
  // Supabase solo redirige a las direcciones permitidas en Authentication → URL Configuration
  const { error } = await publico().auth.resetPasswordForEmail(correo, { redirectTo })
  if (error) {
    if (error.status === 429) throw new ApiError('ESPERA', 'Ya enviamos un correo hace poco. Espera unos minutos e inténtalo de nuevo.')
    // Con el correo por defecto de Supabase solo se envía a los miembros del equipo del proyecto (falta un SMTP propio)
    console.error('resetPasswordForEmail', error.status, error.message)
    throw new ApiError('CORREO_NO_ENVIADO', 'No pudimos enviar el correo de recuperación. Inténtalo más tarde o pide ayuda a la tienda.')
  }
  return { correo: enmascarar(correo) }
})
