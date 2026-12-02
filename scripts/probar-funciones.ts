/**
 * Prueba de punta a punta de las Edge Functions y del RLS contra el proyecto real (necesita scripts/seed.ts).
 * Crea cuentas de prueba (DNI 7000000x) y las borra al final. Deja una compra pagada más para Luis.
 *
 *   $env:SUPABASE_SERVICE_ROLE_KEY = ((npx supabase projects api-keys --remote=fhiikgzkbvecmixbcbnd --reveal -o json | ConvertFrom-Json) | ? type -eq 'secret').api_key
 *   (la clave secreta nueva sb_secret_…: es la que las funciones reconocen para saltar el captcha)
 *   node --experimental-strip-types scripts/probar-funciones.ts
 */
import { createClient } from '@supabase/supabase-js'

const URL = 'https://fhiikgzkbvecmixbcbnd.supabase.co'
const PUBLICA = 'sb_publishable_YcBZewkmTxwKqumvg0mLqQ_yeMwv9FB'
const admin = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })

let fallas = 0
function check(nombre: string, cond: boolean, detalle?: unknown) {
  console.log(`${cond ? '✔' : '✘'} ${nombre}${cond ? '' : ` → ${JSON.stringify(detalle)}`}`)
  if (!cond) fallas++
}

/**
 * Con `token`, como esa persona. Sin token, con la clave secreta en `apikey`: así las funciones públicas no piden captcha
 * (ver exigirCaptcha). Con null, como el navegador sin sesión (clave pública, sin captcha).
 */
async function llamar(fn: string, body: unknown, token?: string | null) {
  const apikey = token === undefined ? process.env.SUPABASE_SERVICE_ROLE_KEY! : PUBLICA
  const r = await fetch(`${URL}/functions/v1/${fn}`, {
    method: 'POST',
    headers: { apikey, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
  return { status: r.status, body: await r.json() }
}

/** Los dos pasos del ingreso: contraseña (CODIGO_ENVIADO; con la clave secreta trae el código) y código del correo. */
async function ingresar(usuario: string, rol?: string, password = 'kipu123') {
  const r1 = await llamar('login-dni', { usuario, password, rol })
  if (r1.body.code !== 'CODIGO_ENVIADO') return r1
  return llamar('login-dni', { accion: 'verificar', dni: usuario, codigo: r1.body.fieldErrors.codigoPrueba })
}

async function entrar(usuario: string, rol?: string, password = 'kipu123') {
  const r = await ingresar(usuario, rol, password)
  if (r.status !== 200) throw new Error(`login ${usuario}: ${JSON.stringify(r.body)}`)
  return r.body.access_token as string
}

/** Cliente de Supabase con la sesión de una persona: lo que ve con RLS. */
const como = (token: string) => createClient(URL, PUBLICA, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } })

try {
  // ---------- Login ----------
  let r = await llamar('login-dni', { usuario: '41526374', password: 'kipu123' })
  check('Rosa (negocio + cliente) debe elegir rol', r.body.code === 'ELEGIR_ROL', r.body)
  r = await llamar('login-dni', { usuario: '41526374', password: 'mal' })
  check('contraseña incorrecta', r.body.code === 'CREDENCIALES', r.body)
  r = await llamar('login-dni', { usuario: '41526374', password: 'kipu123', rol: 'ADMIN_NEGOCIO' })
  check('contraseña correcta envía el código y no da sesión', r.body.code === 'CODIGO_ENVIADO' && !r.body.access_token && /^[a-z]\*\*\*[a-z]@gmail\.com$/.test(r.body.fieldErrors?.correo), r.body)
  const codigoRosa = r.body.fieldErrors?.codigoPrueba as string
  const otroCodigo = codigoRosa === '000000' ? '111111' : '000000'
  r = await llamar('login-dni', { accion: 'reenviar', dni: '41526374' })
  check('reenviar el código enseguida pide esperar', r.body.code === 'ESPERA', r.body)
  r = await llamar('login-dni', { accion: 'verificar', dni: '41526374', codigo: otroCodigo })
  check('código incorrecto dice cuántos intentos quedan', r.body.code === 'CODIGO_INVALIDO' && /4 intentos/.test(r.body.fieldErrors?.codigo), r.body)
  r = await llamar('login-dni', { accion: 'verificar', dni: '41526374', codigo: codigoRosa })
  check('Rosa entra como negocio con su tienda', r.status === 200 && r.body.sesion.rol === 'ADMIN_NEGOCIO' && !!r.body.sesion.tiendaId, r.body)
  const rosa = r.body.access_token as string
  const tiendaRosa = r.body.sesion?.tiendaId
  r = await llamar('login-dni', { accion: 'verificar', dni: '41526374', codigo: codigoRosa })
  check('el código sirve una sola vez', r.body.code === 'CODIGO_VENCIDO', r.body)

  // 5 intentos fallidos agotan el código
  r = await llamar('login-dni', { usuario: '45678912', password: 'kipu123' })
  const codigoJuan = r.body.fieldErrors?.codigoPrueba as string
  const malo = codigoJuan === '000000' ? '111111' : '000000'
  for (let i = 0; i < 4; i++) await llamar('login-dni', { accion: 'verificar', dni: '45678912', codigo: malo })
  r = await llamar('login-dni', { accion: 'verificar', dni: '45678912', codigo: malo })
  check('el quinto intento fallido anula el código', r.body.code === 'CODIGO_VENCIDO', r.body)
  r = await llamar('login-dni', { accion: 'verificar', dni: '45678912', codigo: codigoJuan })
  check('después ni el código correcto sirve', r.body.code === 'CODIGO_VENCIDO', r.body)

  // Saltarse login-dni: sesión directa de Auth con la contraseña (la clave pública está en el navegador)
  const { data: personaRosa } = await admin.from('persona').select('usuario_id').eq('dni', '41526374').single()
  const { data: usuarioRosa } = await admin.auth.admin.getUserById(personaRosa!.usuario_id)
  const { data: directa } = await createClient(URL, PUBLICA, { auth: { persistSession: false } }).auth.signInWithPassword({ email: usuarioRosa.user!.email!, password: 'kipu123' })
  const atajo = directa.session!.access_token
  const veAtajo = (await como(atajo).from('cliente').select('id')).data ?? []
  check('sesión sin código: RLS no muestra nada', veAtajo.length === 0, veAtajo)
  r = await llamar('compras', { accion: 'simular', draft: { clienteId: '00000000-0000-0000-0000-000000000000', items: [], modalidad: 'AL_CORTE' } }, atajo)
  check('sesión sin código: las funciones la rechazan', r.status === 401, r.body)
  await admin.auth.admin.signOut(atajo, 'local')

  // ---------- RLS ----------
  // RLS no sabe con qué rol entró: Rosa ve los clientes de su bodega y además su propio registro de clienta en la peluquería.
  // Por eso la app filtra por la tienda de la sesión al listar clientes.
  const clientesRosa = (await como(rosa).from('cliente').select('dni, tienda_id')).data ?? []
  const deSuTienda = clientesRosa.filter((c) => c.tienda_id === tiendaRosa).map((c) => c.dni).sort()
  const ajenos = clientesRosa.filter((c) => c.tienda_id !== tiendaRosa)
  check('Rosa ve los clientes de su bodega y de otras tiendas solo a sí misma', deSuTienda.join() === '45678912,47258369' && ajenos.every((c) => c.dni === '41526374'), clientesRosa)
  const juan = await entrar('45678912')
  const comprasJuan = (await como(juan).from('compra').select('id, cliente(tienda(nombre))')).data ?? []
  check('Juan ve sus compras de las dos tiendas', comprasJuan.length === 2, comprasJuan)
  const personasJuan = (await como(juan).from('persona').select('dni')).data ?? []
  check('Juan solo ve su propia persona', personasJuan.length === 1 && personasJuan[0].dni === '45678912', personasJuan)
  const escribe = await como(juan).from('compra').update({ total: 1 }).neq('id', '00000000-0000-0000-0000-000000000000').select('id')
  check('Juan no puede modificar compras', (escribe.data ?? []).length === 0, escribe)
  const sinSesion = (await createClient(URL, PUBLICA).from('cliente').select('id')).data ?? []
  check('sin sesión no se ve ningún cliente', sinSesion.length === 0, sinSesion)

  // ---------- Compras ----------
  const { data: cl } = await como(rosa).from('cliente').select('id, dni')
  const juanBodega = cl!.find((c) => c.dni === '45678912')!.id
  const luisBodega = cl!.find((c) => c.dni === '47258369')!.id
  const { data: items } = await como(rosa).from('item_catalogo').select('id, nombre, producto(stock)')
  const arroz = items!.find((i) => i.nombre.startsWith('Arroz'))!
  const azucar = items!.find((i) => i.nombre.startsWith('Azúcar'))!
  const aceite = items!.find((i) => i.nombre.startsWith('Aceite'))!
  // Cada corrida compra 2 arroces: se repone el stock para que la prueba del límite no choque con "sin stock"
  await admin.from('producto').update({ stock: 30 }).eq('item_id', arroz.id)
  const stockAntes = 30

  r = await llamar('compras', { accion: 'simular', draft: { clienteId: juanBodega, items: [{ itemId: arroz.id, cantidad: 1 }], modalidad: 'AL_CORTE' } }, rosa)
  check('Juan en mora no puede comprar en la bodega', r.body.code === 'CLIENTE_EN_MORA', r.body)
  r = await llamar('compras', { accion: 'simular', draft: { clienteId: luisBodega, items: [{ itemId: azucar.id, cantidad: 1 }], modalidad: 'AL_CORTE' } }, rosa)
  check('sin stock (azúcar en 0)', r.body.code === 'SIN_STOCK', r.body)
  r = await llamar('compras', { accion: 'simular', draft: { clienteId: luisBodega, items: [{ itemId: aceite.id, cantidad: 1 }], modalidad: 'EN_MESES', plazoMeses: 2 } }, rosa)
  check('modalidad no permitida (aceite solo al corte)', r.body.code === 'MODALIDAD', r.body)
  r = await llamar('compras', { accion: 'simular', draft: { clienteId: luisBodega, items: [{ itemId: arroz.id, cantidad: 25 }], modalidad: 'AL_CORTE' } }, rosa)
  check('supera el límite de crédito (25 × 24 = 600 > 500)', r.body.code === 'LIMITE_EXCEDIDO', r.body)
  r = await llamar('compras', { accion: 'simular', draft: { clienteId: luisBodega, items: [{ itemId: arroz.id, cantidad: 2 }], modalidad: 'EN_MESES', plazoMeses: 3 } }, rosa)
  const sim = r.body
  check('simulación en 3 meses: 3 cuotas y saldo final 0.00', r.status === 200 && sim.capital === '48.00' && sim.cronograma.length === 3 && sim.cronograma[2].saldo === '0.00', sim)

  r = await llamar('compras', { accion: 'registrar', draft: { clienteId: luisBodega, items: [{ itemId: arroz.id, cantidad: 2 }], modalidad: 'EN_MESES', plazoMeses: 3 } }, rosa)
  check('registrar compra', r.status === 200 && r.body.estado === 'VIGENTE' && r.body.total === '48.00', r.body)
  const compraId = r.body.id
  const { data: arrozDespues } = await admin.from('producto').select('stock').eq('item_id', arroz.id).single()
  check('descuenta el stock (−2)', arrozDespues!.stock === stockAntes - 2, { antes: stockAntes, despues: arrozDespues })
  const { data: cuotas } = await admin.from('cuota').select('numero').eq('compra_id', compraId)
  check('guarda las 3 cuotas', cuotas!.length === 3, cuotas)

  // ---------- Pagos ----------
  r = await llamar('pagos', { accion: 'registrar', clienteId: luisBodega }, rosa)
  const total = r.body.total
  check('pago total con orden mora → interés → capital', r.status === 200 && r.body.aplicado.map((l: { concepto: string }) => l.concepto).join() === 'MORA,INTERES,CAPITAL' && Number(total) > 48, r.body)
  const { data: pagada } = await admin.from('compra').select('pago_id').eq('id', compraId).single()
  check('la compra queda cancelada por el pago', pagada!.pago_id === r.body.id, pagada)
  r = await llamar('pagos', { accion: 'registrar', clienteId: luisBodega }, rosa)
  check('sin deuda no se puede pagar otra vez', r.body.code === 'SIN_DEUDA', r.body)

  r = await llamar('compras', { accion: 'simular', draft: { clienteId: juanBodega, items: [{ itemId: arroz.id, cantidad: 1 }], modalidad: 'AL_CORTE' } }, juan)
  check('un cliente no puede usar la función de compras', r.status === 403, r.body)

  // ---------- Registro de cliente (con código al correo) ----------
  // Gmail con "+": el código llega a la bandeja de Kipu en vez de rebotar
  const nuevo = { dni: '70000001', nombres: 'Prueba', apellidos: 'Uno', fechaNacimiento: '1995-01-01', correo: 'kipuappsoporte+prueba1@gmail.com', celular: '911111111', password: 'secreto1' }
  r = await llamar('registro', nuevo)
  check('registro de cliente', r.status === 200 && r.body.correo === 'k***1@gmail.com', r.body)
  r = await llamar('login-dni', { usuario: '70000001', password: 'secreto1' })
  check('sin confirmar el correo no entra', r.body.code === 'CORREO_SIN_CONFIRMAR', r.body)
  r = await llamar('login-dni', { usuario: '70000001', password: 'mala' })
  check('sin confirmar y con contraseña mala no revela nada', r.body.code === 'CREDENCIALES', r.body)
  r = await llamar('registro', { accion: 'reenviar', dni: '70000001' })
  check('reenviar enseguida pide esperar', r.body.code === 'ESPERA', r.body)
  r = await llamar('registro', { accion: 'verificar', dni: '70000001', codigo: '000000' })
  check('código incorrecto', r.body.code === 'CODIGO_INVALIDO', r.body)
  r = await llamar('registro', { ...nuevo, nombres: 'Prueba Otra' })
  check('mismo DNI sin confirmar puede registrarse de nuevo', r.status === 200, r.body)
  // El código real está en el correo: el admin genera uno de registro (signup) válido para el mismo usuario.
  // Uno de tipo magiclink no sirve: Auth borra la contraseña de una cuenta sin confirmar que se confirma así.
  const { data: enlace } = await admin.auth.admin.generateLink({ type: 'signup', email: nuevo.correo, password: nuevo.password })
  r = await llamar('registro', { accion: 'verificar', dni: '70000001', codigo: enlace.properties?.email_otp })
  check('código correcto confirma el correo', r.status === 200, r.body)
  r = await llamar('registro', { accion: 'reenviar', dni: '70000001' })
  check('ya confirmado no reenvía', r.body.code === 'YA_CONFIRMADO', r.body)
  r = await llamar('registro', nuevo)
  check('mismo DNI otra vez', r.body.code === 'DNI_REGISTRADO', r.body)
  r = await llamar('registro', { ...nuevo, dni: '70000009', correo: 'KIPUAPPSOPORTE+prueba1@gmail.com' })
  check('mismo correo con otro DNI (sin importar mayúsculas)', r.body.code === 'CORREO_REGISTRADO', r.body)
  r = await ingresar('70000001', undefined, 'secreto1')
  check('el nuevo cliente entra', r.status === 200 && r.body.sesion.rol === 'CLIENTE', r.body)

  // ---------- Postulaciones ----------
  const negocio = { nombres: 'Prueba', apellidos: 'Dos', celular: '922222222', negocio: 'Bazar Prueba', rubro: 'Bazar', ciudad: 'Lima', distrito: 'Lince', direccion: 'Av. 1' }
  r = await llamar('postulaciones', { accion: 'enviar', ...negocio, dni: '70000001', correo: nuevo.correo, password: 'otra123' })
  check('cliente que postula con otra contraseña', r.body.code === 'PASSWORD_ACTUAL', r.body)
  r = await llamar('postulaciones', { accion: 'enviar', ...negocio, dni: '70000001', correo: nuevo.correo, password: 'secreto1' })
  check('cliente postula con su contraseña actual', r.status === 200, r.body)
  r = await llamar('postulaciones', { accion: 'enviar', ...negocio, dni: '70000002', correo: 'kipuappsoporte+prueba2@gmail.com', password: 'nueva12' })
  check('persona nueva postula', r.status === 200, r.body)
  r = await llamar('login-dni', { usuario: '70000002', password: 'nueva12' })
  check('postulante nuevo aún no puede entrar', r.body.code === 'SOLICITUD_PENDIENTE', r.body)

  r = await llamar('postulaciones', { accion: 'aceptar', id: '00000000-0000-0000-0000-000000000000' }, rosa)
  check('Rosa no puede aceptar postulaciones', r.status === 403, r.body)
  const sistema = await entrar('10203040')
  const { data: posts } = await como(sistema).from('postulacion').select('id, dni')
  check('el admin del sistema ve las postulaciones', posts!.length === 2, posts)
  r = await llamar('postulaciones', { accion: 'aceptar', id: posts!.find((p) => p.dni === '70000001')!.id }, sistema)
  check('aceptar crea la tienda', r.status === 200 && r.body.nombre === 'Bazar Prueba' && r.body.adminUsuario === '70000001', r.body)
  r = await llamar('login-dni', { usuario: '70000001', password: 'secreto1' })
  check('con una sola contraseña ahora elige rol', r.body.code === 'ELEGIR_ROL', r.body)
  const pid2 = posts!.find((p) => p.dni === '70000002')!.id
  const { data: post2 } = await admin.from('postulacion').select('usuario_id').eq('id', pid2).single()
  r = await llamar('postulaciones', { accion: 'denegar', id: pid2, motivo: 'corto' }, sistema)
  check('denegar sin un motivo claro', r.body.code === 'DATOS_INVALIDOS' && !!r.body.fieldErrors?.motivo, r.body)
  r = await llamar('postulaciones', { accion: 'denegar', id: pid2, motivo: 'Prueba automática: el RUC no corresponde al negocio.\nRevísalo y envía una nueva solicitud.' }, sistema)
  check('denegar', r.status === 200, r.body)
  const { data: borrado } = await admin.auth.admin.getUserById(post2!.usuario_id)
  check('denegar borra el usuario creado al postular', !borrado.user, borrado)

  // ---------- Captcha (como desde el navegador: sin service_role) ----------
  r = await llamar('login-dni', { usuario: '41526374', password: 'kipu123' }, null)
  check('login sin captcha', r.body.code === 'CAPTCHA', r.body)
  r = await llamar('registro', { ...nuevo, dni: '70000008', correo: 'kipuappsoporte+prueba8@gmail.com' }, null)
  check('registro sin captcha', r.body.code === 'CAPTCHA', r.body)
  r = await llamar('recuperar', { dni: '41526374' }, null)
  check('recuperar sin captcha', r.body.code === 'CAPTCHA', r.body)
  r = await llamar('postulaciones', { accion: 'enviar', ...negocio, dni: '70000008', correo: 'kipuappsoporte+prueba8@gmail.com', password: 'nueva12' }, null)
  check('postular sin captcha', r.body.code === 'CAPTCHA', r.body)

  // ---------- Recuperar ----------
  r = await llamar('recuperar', { dni: '79999999' })
  check('recuperar con DNI sin cuenta', r.body.code === 'SIN_CUENTA', r.body)
} finally {
  // Limpieza: personas, tiendas y usuarios de prueba
  const { data: tiendas } = await admin.from('cuenta').select('tienda_id').like('dni', '7000000%').not('tienda_id', 'is', null)
  const { data: personas } = await admin.from('persona').select('usuario_id').like('dni', '7000000%')
  // Usuarios creados al postular que no llegaron a persona (si una corrida se cortó a la mitad)
  const { data: postulantes } = await admin.from('postulacion').select('usuario_id').like('dni', '7000000%')
  for (const p of postulantes ?? []) if (p.usuario_id) await admin.auth.admin.deleteUser(p.usuario_id)
  await admin.from('postulacion').delete().like('dni', '7000000%')
  await admin.from('cuenta').delete().like('dni', '7000000%')
  if (tiendas?.length) await admin.from('tienda').delete().in('id', tiendas.map((t) => t.tienda_id))
  await admin.from('persona').delete().like('dni', '7000000%')
  for (const p of personas ?? []) if (p.usuario_id) await admin.auth.admin.deleteUser(p.usuario_id)
  console.log(fallas ? `\n${fallas} prueba(s) fallaron` : '\nTodo bien')
}
