/**
 * Implementación Supabase de los contratos (VITE_API_MODE=supabase).
 * Lecturas: directo a las tablas (RLS decide qué ve cada persona). Escrituras con reglas o dinero: Edge Functions.
 * RLS no sabe con qué rol entró la persona (un admin también puede ser cliente en otra tienda):
 * por eso aquí se filtra siempre por la tienda o el DNI de la sesión.
 */
import { getSesion } from '@/app/stores/session'
import { ApiError, type Compra, type ItemCatalogoInput, type Sesion, type Simulacion, type Tienda, type TiendaInput } from '@/models'
import { gtMoney, sumMoney } from '@/shared/lib/decimal'
import { todayISO } from '@/shared/lib/format'
import type { Api } from '../contracts'
import { invocar, noEncontrado, q, supabase } from './conexion'
import {
  clienteDe,
  compraDe,
  desglose,
  estadoCuentaDe,
  type FilaCliente,
  type FilaCompra,
  type FilaItem,
  type FilaTienda,
  itemDe,
  planDe,
  postulacionDe,
  proximaCuota,
  SEL_CLIENTE,
  SEL_COMPRA,
  SEL_ITEM,
  tiendaDe,
} from './mapeo'

/* ---------- Sesión ---------- */

function sesion(rol?: Sesion['rol']): Sesion {
  const s = getSesion()
  if (!s) throw new ApiError('NO_AUTORIZADO', 'Sesión expirada')
  if (rol && s.rol !== rol) throw new ApiError('PROHIBIDO', 'Sin permiso')
  return s
}

const tiendaActual = () => sesion('ADMIN_NEGOCIO').tiendaId!

/** DNI de quien inició sesión (para las consultas del rol Cliente). */
async function miDni() {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new ApiError('NO_AUTORIZADO', 'Sesión expirada')
  return (await q(supabase.from('persona').select('dni').eq('usuario_id', data.session.user.id).single())).dni
}

/* ---------- Lecturas comunes ---------- */

const clientesDeTienda = async () => (await q(supabase.from('cliente').select(SEL_CLIENTE).eq('tienda_id', tiendaActual()))) as unknown as FilaCliente[]

async function clienteDeTienda(id: string) {
  return (await q(supabase.from('cliente').select(SEL_CLIENTE).eq('id', id).eq('tienda_id', tiendaActual()).maybeSingle())) as unknown as FilaCliente
}

type MiRegistro = FilaCliente & { tienda: FilaTienda }
async function misRegistros() {
  sesion('CLIENTE')
  return (await q(supabase.from('cliente').select(`${SEL_CLIENTE}, tienda(*)`).eq('dni', await miDni()))) as unknown as MiRegistro[]
}

const porFechaDesc = (a: { fecha: string }, b: { fecha: string }) => b.fecha.localeCompare(a.fecha)

async function tienda(id: string) {
  return tiendaDe((await q(supabase.from('tienda').select('*, cuenta(dni, rol)').eq('id', id).maybeSingle())) as FilaTienda)
}

/* ---------- Imágenes del catálogo (bucket público "productos", carpeta de la tienda) ---------- */

async function subirImagen(dataUrl: string) {
  const blob = await (await fetch(dataUrl)).blob()
  const ruta = `${tiendaActual()}/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage.from('productos').upload(ruta, blob, { contentType: blob.type || 'image/webp' })
  if (error) throw new ApiError('IMAGEN', 'No se pudo subir la imagen. Intenta de nuevo.')
  return supabase.storage.from('productos').getPublicUrl(ruta).data.publicUrl
}

async function borrarImagen(url?: string | null) {
  const ruta = url?.split('/object/public/productos/')[1]
  if (ruta) await supabase.storage.from('productos').remove([ruta])
}

/** Columnas de item_catalogo + producto a partir del formulario. */
async function guardarItem(id: string | null, input: ItemCatalogoInput) {
  const imagen = input.imagenUrl?.startsWith('data:') ? await subirImagen(input.imagenUrl) : input.imagenUrl
  const fila = {
    tipo: input.tipo,
    nombre: input.nombre,
    descripcion: input.descripcion || null,
    imagen_url: imagen || null,
    proveedor: input.proveedor || null,
    precio_contado: input.precioContado,
    precio_credito: input.precioCredito,
    estado: input.estado,
  }
  const itemId = id
    ? (await q(supabase.from('item_catalogo').update(fila).eq('id', id).eq('tienda_id', tiendaActual()).select('id').maybeSingle())).id
    : (await q(supabase.from('item_catalogo').insert({ ...fila, tienda_id: tiendaActual() }).select('id').single())).id
  try {
    if (input.tipo === 'PRODUCTO') {
      await q(supabase.from('producto').upsert({ item_id: itemId, marca: input.marca || null, unidad_medida: input.unidadMedida, stock: input.stock }).select('item_id'))
    }
    await q(supabase.from('item_modalidad').delete().eq('item_id', itemId).select('item_id'))
    await q(supabase.from('item_modalidad').insert(input.modalidades.map((modalidad) => ({ item_id: itemId, modalidad }))).select('item_id'))
  } catch (e) {
    // Un ítem nuevo a medias no sirve: se borra para poder reintentarlo
    if (!id) await supabase.from('item_catalogo').delete().eq('id', itemId)
    throw e
  }
  return getItem(itemId)
}

async function getItem(id: string) {
  return itemDe((await q(supabase.from('item_catalogo').select(SEL_ITEM).eq('id', id).eq('tienda_id', tiendaActual()).maybeSingle())) as FilaItem)
}

/* ---------- API ---------- */

export const supabaseApi: Api = {
  auth: {
    async login(credenciales) {
      await invocar('login-dni', credenciales)
      // login-dni siempre responde con un error (CODIGO_ENVIADO u otro): la sesión llega en verificarIngreso
      throw new ApiError('ERROR', 'No se pudo ingresar')
    },
    async verificarIngreso(dni, codigo) {
      const r = await invocar<{ access_token: string; refresh_token: string; sesion: Sesion }>('login-dni', { accion: 'verificar', dni, codigo })
      await supabase.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token })
      return r.sesion
    },
    reenviarCodigoIngreso: (dni) => invocar('login-dni', { accion: 'reenviar', dni }),
    registrarCliente: (input) => invocar('registro', input),
    async verificarCorreo(dni, codigo) {
      await invocar('registro', { accion: 'verificar', dni, codigo })
    },
    reenviarCodigo: (dni) => invocar('registro', { accion: 'reenviar', dni }),
    recuperar: (dni, redirectTo, captcha) => invocar('recuperar', { dni, redirectTo, captcha }),
    async cambiarPassword(password) {
      const { data } = await supabase.auth.getSession()
      if (!data.session) throw new ApiError('SIN_ENLACE', 'El enlace venció o ya se usó. Pide uno nuevo desde "¿Olvidaste tu contraseña?".')
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        if (error.code === 'same_password') throw new ApiError('MISMA_PASSWORD', 'Misma contraseña', { password: 'Debe ser distinta a la anterior' })
        if (error.code === 'weak_password') throw new ApiError('PASSWORD_DEBIL', 'Contraseña débil', { password: 'Usa al menos 6 caracteres' })
        throw new ApiError('ERROR', 'No se pudo cambiar la contraseña. Pide un enlace nuevo.')
      }
      // Que vuelva a entrar con su DNI y la contraseña nueva
      await supabase.auth.signOut()
    },
    async logout() {
      await supabase.auth.signOut()
    },
  },

  postulaciones: {
    async enviar(input) {
      await invocar('postulaciones', { accion: 'enviar', ...input })
    },
    async list() {
      sesion('ADMIN_SISTEMA')
      const filas = await q(supabase.from('postulacion').select('*').order('fecha'))
      return filas.map(postulacionDe)
    },
    async get(id) {
      sesion('ADMIN_SISTEMA')
      return postulacionDe(await q(supabase.from('postulacion').select('*').eq('id', id).maybeSingle()))
    },
    aceptar: (id) => invocar<Tienda>('postulaciones', { accion: 'aceptar', id }),
    async denegar(id, motivo) {
      await invocar('postulaciones', { accion: 'denegar', id, motivo })
    },
  },

  tiendas: {
    async list(texto) {
      sesion('ADMIN_SISTEMA')
      const term = texto?.trim().toLowerCase()
      const filas = (await q(supabase.from('tienda').select('*, cuenta(dni, rol)').order('creada_en'))) as FilaTienda[]
      return filas.map(tiendaDe).filter((t) => !term || `${t.nombre} ${t.rubro} ${t.direccion ?? ''} ${t.distrito ?? ''} ${t.ciudad ?? ''}`.toLowerCase().includes(term))
    },
    get: (id) => (sesion('ADMIN_SISTEMA'), tienda(id)),
    async create() {
      throw new ApiError('NO_DISPONIBLE', 'Las tiendas se crean al aceptar una postulación')
    },
    async update(id, input: TiendaInput) {
      sesion('ADMIN_SISTEMA')
      const fila = {
        nombre: input.nombre,
        rubro: input.rubro,
        ruc: input.ruc || null,
        correo: input.correo || null,
        ciudad: input.ciudad || null,
        distrito: input.distrito || null,
        direccion: input.direccion || null,
        telefono: input.telefono || null,
      }
      await q(supabase.from('tienda').update(fila).eq('id', id).select('id').maybeSingle())
      return tienda(id)
    },
    async setEstado(id, estado) {
      sesion('ADMIN_SISTEMA')
      await q(supabase.from('tienda').update({ estado }).eq('id', id).select('id').maybeSingle())
      return tienda(id)
    },
    setCredenciales: (id, cred) => invocar<Tienda>('tiendas', { accion: 'credenciales', tiendaId: id, usuario: cred.usuario, password: cred.password }),
  },

  catalogo: {
    async list({ tipo, q: texto, soloActivos }) {
      let consulta = supabase.from('item_catalogo').select(SEL_ITEM).eq('tienda_id', tiendaActual()).eq('tipo', tipo).order('nombre')
      if (soloActivos) consulta = consulta.eq('estado', 'ACTIVO')
      const term = texto?.trim().toLowerCase()
      const filas = (await q(consulta)) as unknown as FilaItem[]
      return filas.map(itemDe).filter((i) => !term || i.nombre.toLowerCase().includes(term))
    },
    get: getItem,
    create: (input) => guardarItem(null, input),
    update: (id, input) => guardarItem(id, input),
    async setEstado(id, estado) {
      await q(supabase.from('item_catalogo').update({ estado }).eq('id', id).eq('tienda_id', tiendaActual()).select('id').maybeSingle())
      return getItem(id)
    },
    async remove(id) {
      // Las compras ya registradas conservan su copia (compra_item.item_id queda en null)
      const borrado = await q(supabase.from('item_catalogo').delete().eq('id', id).eq('tienda_id', tiendaActual()).select('imagen_url').maybeSingle())
      await borrarImagen(borrado.imagen_url)
    },
  },

  clientes: {
    async list(texto) {
      const hoy = todayISO()
      const term = texto?.trim().toLowerCase()
      return (await clientesDeTienda()).map((c) => clienteDe(c, hoy)).filter((c) => !term || `${c.nombre} ${c.documento}`.toLowerCase().includes(term))
    },
    get: async (id) => clienteDe(await clienteDeTienda(id), todayISO()),
    async create() {
      throw new ApiError('NO_DISPONIBLE', 'Registra al cliente desde Registrar compra → Nuevo cliente')
    },
    async update(id, input) {
      const cli = await clienteDeTienda(id)
      const p = cli.persona
      const datos = { nombres: input.nombres, apellidos: input.apellidos, fecha_nacimiento: input.fechaNacimiento, celular: input.telefono || null, direccion: input.direccion || null }
      const cambiaPersona = (Object.keys(datos) as (keyof typeof datos)[]).some((k) => (p[k] ?? null) !== datos[k])
      // Quien tiene cuenta en Kipu cambia sus datos personales él mismo; la tienda solo sus condiciones
      if (cambiaPersona && p.usuario_id) {
        throw new ApiError('DATOS_PROPIOS', 'Datos del cliente', { nombres: 'Este cliente tiene cuenta en Kipu: sus datos personales solo los cambia él' })
      }
      const k = input.condiciones
      await q(
        supabase
          .from('cliente')
          .update({
            moneda: k.moneda,
            tipo_tasa: k.tipoTasa,
            periodo_tasa: k.periodoTasa,
            capitalizacion: k.tipoTasa === 'NOMINAL' ? k.capitalizacion : null,
            tasa: k.tasa,
            tipo_tasa_moratoria: k.tipoTasaMoratoria,
            periodo_tasa_moratoria: k.periodoTasaMoratoria,
            capitalizacion_moratoria: k.tipoTasaMoratoria === 'NOMINAL' ? k.capitalizacionMoratoria : null,
            tasa_moratoria: k.tasaMoratoria,
            limite_credito: k.limiteCredito,
            max_meses: k.maxMeses,
            dia_corte: k.diaCorte,
            dia_pago: k.diaPago,
          })
          .eq('id', id)
          .eq('tienda_id', tiendaActual())
          .select('id')
          .maybeSingle(),
      )
      if (cambiaPersona) await q(supabase.from('persona').update(datos).eq('dni', cli.dni).select('dni').maybeSingle())
      return clienteDe(await clienteDeTienda(id), todayISO())
    },
    async listCompras(clienteId) {
      return (await clienteDeTienda(clienteId)).compra.map((c) => compraDe(c)).sort(porFechaDesc)
    },
  },

  compras: {
    simular: (draft) => invocar<Simulacion>('compras', { accion: 'simular', draft }),
    registrar: (draft) => invocar<Compra>('compras', { accion: 'registrar', draft }),
    async getPlan(compraId) {
      const s = sesion()
      const c = (await q(supabase.from('compra').select(`${SEL_COMPRA}, cliente(tienda_id, dni)`).eq('id', compraId).maybeSingle())) as unknown as FilaCompra & {
        cliente: { tienda_id: string; dni: string }
      }
      const permitido = s.rol === 'ADMIN_NEGOCIO' ? c.cliente.tienda_id === s.tiendaId : s.rol === 'CLIENTE' && c.cliente.dni === (await miDni())
      if (!permitido) throw noEncontrado()
      return planDe(c, todayISO())
    },
  },

  cobranza: {
    async listCuentasPorCobrar() {
      const hoy = todayISO()
      return (await clientesDeTienda()).flatMap((fila) => {
        const d = desglose(fila, hoy)
        if (!gtMoney(d.total, '0')) return []
        const c = clienteDe(fila, hoy)
        return [{ cliente: { id: c.id, nombre: c.nombre, documento: c.documento, estado: c.estado }, moneda: d.moneda, total: d.total, diasMora: d.diasMora }]
      })
    },
    getDeuda: async (clienteId) => desglose(await clienteDeTienda(clienteId), todayISO()),
    getEstadoCuenta: async (clienteId) => estadoCuentaDe(await clienteDeTienda(clienteId), todayISO()),
    async previewPago(clienteId) {
      const d = desglose(await clienteDeTienda(clienteId), todayISO())
      return {
        clienteId,
        moneda: d.moneda,
        orden: [
          { concepto: 'MORA', monto: d.interesMoratorio },
          { concepto: 'INTERES', monto: d.interesCompensatorio },
          { concepto: 'CAPITAL', monto: d.capital },
        ],
        total: d.total,
      }
    },
    registrarPago: (clienteId) => invocar('pagos', { accion: 'registrar', clienteId }),
    async getPago(pagoId) {
      const p = (await q(
        supabase.from('pago').select('id, cliente_id, fecha, moneda, total, pago_detalle(concepto, monto), cliente(tienda_id, persona(nombres, apellidos))').eq('id', pagoId).maybeSingle(),
      )) as unknown as {
        id: string
        cliente_id: string
        fecha: string
        moneda: Compra['moneda']
        total: number
        pago_detalle: { concepto: 'MORA' | 'INTERES' | 'CAPITAL'; monto: number }[]
        cliente: { tienda_id: string; persona: { nombres: string; apellidos: string } }
      }
      if (p.cliente.tienda_id !== tiendaActual()) throw noEncontrado()
      const orden = ['MORA', 'INTERES', 'CAPITAL']
      return {
        id: p.id,
        clienteId: p.cliente_id,
        clienteNombre: `${p.cliente.persona.nombres} ${p.cliente.persona.apellidos}`,
        fecha: p.fecha,
        moneda: p.moneda,
        aplicado: [...p.pago_detalle].sort((a, b) => orden.indexOf(a.concepto) - orden.indexOf(b.concepto)).map((l) => ({ concepto: l.concepto, monto: sumMoney([String(l.monto)]) })),
        total: sumMoney([String(p.total)]),
      }
    },
  },

  inicio: {
    async resumen() {
      const hoy = todayISO()
      const [t, filas] = await Promise.all([tienda(tiendaActual()), clientesDeTienda()])
      const clientes = filas.map((f) => ({ fila: f, cliente: clienteDe(f, hoy), deuda: desglose(f, hoy) }))
      return {
        tienda: { nombre: t.nombre, rubro: t.rubro },
        moneda: 'PEN',
        porCobrar: sumMoney(clientes.map((c) => c.deuda.total)),
        clientesEnMora: clientes.filter((c) => c.cliente.estado === 'EN_MORA').length,
        comprasHoy: filas.flatMap((f) => f.compra).filter((c) => c.fecha === hoy).length,
        proximosPagos: clientes
          .flatMap(({ fila, cliente }) => {
            const q = proximaCuota(fila, hoy)
            return q ? [{ clienteId: cliente.id, cliente: cliente.nombre, monto: q.cuota, fecha: q.fechaVencimiento }] : []
          })
          .sort((a, b) => a.fecha.localeCompare(b.fecha)),
      }
    },
  },

  miCuenta: {
    async resumen() {
      const hoy = todayISO()
      return {
        cuentas: (await misRegistros()).map((r) => ({
          cliente: clienteDe(r, hoy),
          tienda: { nombre: r.tienda.nombre, rubro: r.tienda.rubro, direccion: r.tienda.direccion ?? undefined, distrito: r.tienda.distrito ?? undefined, ciudad: r.tienda.ciudad ?? undefined, telefono: r.tienda.telefono ?? undefined },
          proximoPago: proximaCuota(r, hoy)?.fechaVencimiento,
        })),
      }
    },
    async compras() {
      return (await misRegistros()).flatMap((r) => r.compra.map((c) => compraDe(c, r.tienda.nombre))).sort(porFechaDesc)
    },
    async planes() {
      const hoy = todayISO()
      return (await misRegistros())
        .flatMap((r) => r.compra.filter((c) => c.modalidad === 'EN_MESES').map((c) => planDe(c, hoy, r.tienda.nombre)))
        .sort((a, b) => b.compra.fecha.localeCompare(a.compra.fecha))
    },
    async estadoCuenta() {
      const hoy = todayISO()
      return (await misRegistros()).map((r) => ({ ...estadoCuentaDe(r, hoy), tienda: r.tienda.nombre }))
    },
  },
}
