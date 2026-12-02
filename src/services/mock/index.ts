/**
 * Implementación MOCK de los contratos.
 * Las compras y la mora se calculan con las reglas del enunciado (`shared/lib/credito.ts`).
 */
import { getSesion } from '@/app/stores/session'
import {
  ApiError,
  type Cliente,
  type ClienteInput,
  type Compra,
  type CompraDraft,
  type Cuota,
  type CuentaPorCobrar,
  type DesgloseDeuda,
  type EstadoCuenta,
  type ItemCatalogo,
  type Pago,
  type PlanPagos,
  type Postulacion,
  type Sesion,
  type Simulacion,
  type Tienda,
} from '@/models'
import { Decimal, gtMoney, sumMoney, toMoney } from '@/shared/lib/decimal'
import { calcularCredito, cicloDeCompra, dias360, moraPendiente } from '@/shared/lib/credito'
import { todayISO } from '@/shared/lib/format'
import type { Api } from '../contracts'
import { createSeed, DB_VERSION, type MockCliente, type MockCompra, type MockDb, type MockPostulacion, type MockUsuario } from './seed'

const STORAGE_KEY = 'kipu-mock-db'

function load(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb
      if (parsed.version === DB_VERSION) return parsed
    }
  } catch {
    /* almacenamiento no disponible: usar semilla en memoria */
  }
  return createSeed()
}

let db = load()

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    /* sin persistencia */
  }
}

export function resetMockDb() {
  db = createSeed()
  save()
}

const delay = (ms = 280) => new Promise((r) => setTimeout(r, ms))

/** r***a@gmail.com, igual que el servidor. */
function enmascarar(correo: string) {
  const [u, dominio] = correo.split('@')
  return `${u[0]}***${u.length > 1 ? u[u.length - 1] : ''}@${dominio}`
}
const nextId = (prefix: string) => `${prefix}-${++db.seq}`
const clone = <T>(v: T): T => structuredClone(v)

function requireSesion(rol?: Sesion['rol']): Sesion {
  const s = getSesion()
  if (!s) throw new ApiError('NO_AUTORIZADO', 'Sesión expirada')
  if (rol && s.rol !== rol) throw new ApiError('PROHIBIDO', 'Sin permiso')
  return s
}

function tiendaActual(): string {
  const s = requireSesion('ADMIN_NEGOCIO')
  return s.tiendaId!
}

function notFound(): never {
  throw new ApiError('NO_ENCONTRADO', 'No encontrado')
}

/* ---------- Derivados ---------- */

function comprasVigentes(clienteId: string) {
  return db.compras.filter((c) => c.clienteId === clienteId && c.estado === 'VIGENTE')
}

function desglose(cli: MockCliente): DesgloseDeuda {
  const vigentes = comprasVigentes(cli.id)
  const capital = sumMoney(vigentes.map((c) => c.total))
  // Interés = lo que falta pagar − capital (incluye el período previo capitalizado en compras en meses)
  const interes = toMoney(Decimal.max(0, new Decimal(sumMoney(vigentes.flatMap((c) => c.cronograma.slice(c.cuotasPagadas).map((q) => q.cuota)))).minus(capital)))
  const hoy = todayISO()
  // Interés moratorio de las cuotas vencidas, con la tasa moratoria copiada en cada compra
  const mora = sumMoney(
    vigentes.map((c) => {
      const k = c.condiciones ?? cli.condiciones
      const pendientes = c.cronograma.slice(c.cuotasPagadas).map((q) => ({ cuota: q.cuota, fechaVencimiento: q.fechaVencimiento }))
      return moraPendiente(pendientes, { tipoTasa: k.tipoTasaMoratoria, periodoTasa: k.periodoTasaMoratoria, capitalizacion: k.capitalizacionMoratoria, tasa: k.tasaMoratoria }, hoy)
    }),
  )
  // En mora si hay una cuota vencida sin pagar
  const vencida = vigentes
    .flatMap((c) => c.cronograma.slice(c.cuotasPagadas).map((q) => q.fechaVencimiento))
    .filter((f) => f < hoy)
    .sort()[0]
  const diasMora = vencida ? dias360(vencida, hoy) : 0
  return {
    clienteId: cli.id,
    moneda: cli.condiciones.moneda,
    capital,
    interesCompensatorio: interes,
    interesMoratorio: mora,
    diasMora,
    total: sumMoney([capital, interes, mora]),
  }
}

function toCliente(cli: MockCliente): Cliente {
  const d = desglose(cli)
  const { tiendaId: _t, ...rest } = cli
  const alDia = !gtMoney(d.total, '0')
  return clone({
    ...rest,
    deuda: d.total,
    creditoDisponible: toMoney(Decimal.max(0, new Decimal(cli.condiciones.limiteCredito).minus(d.capital))),
    estado: d.diasMora > 0 ? 'EN_MORA' : alDia ? 'AL_DIA' : 'CON_DEUDA',
    cumplido: alDia && db.compras.some((c) => c.clienteId === cli.id && c.estado === 'PAGADA'),
  })
}

function toCompra(c: MockCompra): Compra {
  const { tiendaId: _t, fechaCorte: _fc, fechaPago: _fp, periodoGracia: _pg, cuota: _q, cronograma: _cr, cuotasPagadas: _cp, ...rest } = c
  return clone(rest)
}

function cuotasConEstado(c: MockCompra): Cuota[] {
  const hoy = todayISO()
  let proximaMarcada = false
  return c.cronograma.map((q, i) => {
    if (i < c.cuotasPagadas || c.estado === 'PAGADA') return { ...q, estado: 'PAGADA' }
    if (q.fechaVencimiento < hoy) return { ...q, estado: 'VENCIDA' }
    if (!proximaMarcada) {
      proximaMarcada = true
      return { ...q, estado: 'PROXIMA' }
    }
    return { ...q, estado: 'PENDIENTE' }
  })
}

function planDe(c: MockCompra): PlanPagos {
  // Condiciones con las que se registró la compra (las de la semilla no tienen copia: usan las actuales)
  const k = c.condiciones ?? db.clientes.find((x) => x.id === c.clienteId)!.condiciones
  return {
    compra: toCompra(c),
    resumen: {
      moneda: c.moneda,
      modalidad: c.modalidad,
      capital: c.total,
      tipoTasa: k.tipoTasa,
      periodoTasa: k.periodoTasa,
      tasa: k.tasa,
      plazo: c.plazo ?? 1,
      fechaCompra: c.fecha,
      fechaCorte: c.fechaCorte,
      fechaPago: c.fechaPago,
      periodoGracia: c.periodoGracia,
      interesPrevio: c.interesPrevio ?? '0.00',
      interes: toMoney(new Decimal(sumMoney(c.cronograma.map((q) => q.cuota))).minus(c.total)),
      total: sumMoney(c.cronograma.map((q) => q.cuota)),
      cuota: c.cuota,
      cronograma: cuotasConEstado(c),
    },
  }
}

/** Registros del cliente de la sesión en todas las tiendas (se enlazan por su DNI). */
function misRegistros(): MockCliente[] {
  const s = requireSesion('CLIENTE')
  const dni = db.usuarios.find((u) => u.id === s.usuarioId)?.usuario ?? notFound()
  return db.clientes.filter((c) => c.documento === dni)
}

const nombreTienda = (tiendaId: string) => db.tiendas.find((t) => t.id === tiendaId)?.nombre ?? ''
const conTienda = (c: MockCompra): Compra => ({ ...toCompra(c), tienda: nombreTienda(c.tiendaId) })

/** Arma un cliente de la tienda sin guardarlo; falla si el documento ya está registrado en ella. */
function nuevoCliente(input: ClienteInput, tiendaId: string, id: string): MockCliente {
  if (db.clientes.some((c) => c.tiendaId === tiendaId && c.documento === input.documento)) {
    throw new ApiError('DOCUMENTO_EXISTE', 'Documento ya registrado', { documento: 'Documento ya registrado' })
  }
  return { ...clone(input), nombre: `${input.nombres} ${input.apellidos}`, id, tiendaId }
}

function clienteDeTienda(id: string): MockCliente {
  const tiendaId = tiendaActual()
  return db.clientes.find((c) => c.id === id && c.tiendaId === tiendaId) ?? notFound()
}

function estadoCuenta(cli: MockCliente): EstadoCuenta {
  const d = desglose(cli)
  const hoy = todayISO()
  const { fechaCorte, fechaPago } = cicloDeCompra(hoy, cli.condiciones.diaCorte, cli.condiciones.diaPago)
  return {
    cliente: { id: cli.id, nombre: cli.nombre, documento: cli.documento },
    moneda: cli.condiciones.moneda,
    fechaCorte,
    fechaPago,
    compras: comprasVigentes(cli.id)
      .map(toCompra)
      .sort((a, b) => a.fecha.localeCompare(b.fecha)),
    totalCompras: d.capital,
    intereses: d.interesCompensatorio,
    mora: d.interesMoratorio,
    total: d.total,
  }
}

function simulacion(cli: MockCliente, draft: CompraDraft): Simulacion {
  const capital = sumMoney(draft.items.map((i) => i.subtotal))
  const cond = cli.condiciones
  const plazo = draft.modalidad === 'EN_MESES' ? draft.plazoMeses ?? 1 : null
  const r = calcularCredito(capital, cond, draft.fecha, plazo)
  return {
    moneda: cond.moneda,
    modalidad: draft.modalidad,
    capital,
    tipoTasa: cond.tipoTasa,
    periodoTasa: cond.periodoTasa,
    tasa: cond.tasa,
    plazo: plazo ?? 1,
    fechaCompra: draft.fecha,
    fechaCorte: r.fechaCorte,
    fechaPago: r.fechaPago,
    periodoGracia: r.diasPrevios,
    interesPrevio: r.interesPrevio,
    interes: r.interes,
    total: r.total,
    cuota: r.cronograma[0].cuota,
    cronograma: r.cronograma.map((q, i) => ({ ...q, estado: i === 0 ? 'PROXIMA' : 'PENDIENTE' })),
  }
}

function validarDraft(cli: MockCliente, draft: CompraDraft) {
  if (desglose(cli).diasMora > 0) throw new ApiError('CLIENTE_EN_MORA', 'El cliente tiene una deuda vencida o en mora: debe regularizarla antes de comprar')
  if (draft.items.length === 0) throw new ApiError('SIN_ITEMS', 'Agrega al menos un ítem')
  for (const it of draft.items) {
    const item = db.items.find((i) => i.id === it.itemId && i.tiendaId === cli.tiendaId)
    if (!item || item.estado !== 'ACTIVO') throw new ApiError('ITEM_NO_DISPONIBLE', `${it.nombre} ya no está disponible`)
    if (item.tipo === 'PRODUCTO' && it.cantidad > item.stock) throw new ApiError('SIN_STOCK', `Stock insuficiente de ${it.nombre}`)
    if (!item.modalidades.includes(draft.modalidad)) throw new ApiError('MODALIDAD', `${it.nombre} no permite esta modalidad`)
  }
  const total = sumMoney(draft.items.map((i) => i.subtotal))
  if (gtMoney(total, toCliente(cli).creditoDisponible)) {
    throw new ApiError('LIMITE_EXCEDIDO', 'Supera el crédito disponible')
  }
  if (draft.modalidad === 'EN_MESES') {
    const p = draft.plazoMeses ?? 0
    if (p < 1 || p > cli.condiciones.maxMeses) throw new ApiError('PLAZO_INVALIDO', 'Plazo fuera del máximo', { plazoMeses: 'Plazo fuera del máximo' })
  }
}

/** La contraseña de la solicitud nunca sale del servicio. */
function sinPassword(p: MockPostulacion): Postulacion {
  const copia: Partial<MockPostulacion> = clone(p)
  delete copia.password
  return copia as Postulacion
}

/** Un DNI tiene como máximo una cuenta por rol (puede ser admin de una tienda y cliente a la vez). */
function assertUsuarioLibre(usuario: string, rol: Sesion['rol'], exceptoId?: string) {
  if (db.usuarios.some((u) => u.usuario === usuario && u.rol === rol && u.id !== exceptoId)) {
    throw new ApiError('USUARIO_EXISTE', 'DNI ya registrado', { usuario: 'DNI ya registrado' })
  }
}

/**
 * Acceso del admin de una tienda. También le crea su cuenta de cliente con el mismo DNI y contraseña,
 * salvo que ya fuera cliente (se registró antes y luego solicitó su negocio): esa cuenta se conserva.
 * Una persona tiene una sola contraseña: si ya tenía cuenta, el admin usa la que ya tenía.
 */
function crearAdmin(usuario: string, password: string, nombre: string, tiendaId: string, contacto: Pick<MockUsuario, 'correo' | 'celular'> = {}) {
  password = passwordDe(usuario) ?? password
  db.usuarios.push({ id: nextId('u'), usuario, password, nombre, rol: 'ADMIN_NEGOCIO', tiendaId, ...contacto })
  if (!db.usuarios.some((u) => u.usuario === usuario && u.rol === 'CLIENTE')) {
    db.usuarios.push({ id: nextId('u'), usuario, password, nombre, rol: 'CLIENTE', ...contacto })
  }
}

/** Contraseña de la persona (todas sus cuentas comparten la misma), o undefined si aún no tiene cuenta. */
function passwordDe(dni: string) {
  return db.usuarios.find((u) => u.usuario === dni)?.password
}

/** Un correo pertenece a un solo DNI: con él se recupera la contraseña. */
function assertCorreoLibre(correo: string, dni: string) {
  const c = correo.trim().toLowerCase()
  const usado = db.usuarios.some((u) => u.usuario !== dni && u.correo?.toLowerCase() === c) || db.postulaciones.some((p) => p.dni !== dni && p.correo.toLowerCase() === c)
  if (usado) throw new ApiError('CORREO_REGISTRADO', 'Correo ya registrado', { correo: 'Este correo ya está registrado con otro DNI' })
}

/* ---------- API ---------- */

/** DNI → sesión que se abre al ingresar el código (segundo paso del ingreso). */
const ingresosPendientes = new Map<string, Sesion>()

export const mockApi: Api = {
  auth: {
    async login({ usuario, password, rol }) {
      await delay(450)
      const cuentas = db.usuarios.filter((x) => x.usuario === usuario.trim() && x.password === password && (!rol || x.rol === rol))
      if (cuentas.length > 1) throw new ApiError('ELEGIR_ROL', '¿Cómo quieres ingresar?')
      const u = cuentas[0]
      if (!u) throw new ApiError('CREDENCIALES', 'Usuario o contraseña incorrectos')
      if (u.tiendaId) {
        const t = db.tiendas.find((x) => x.id === u.tiendaId)
        if (t?.estado === 'INACTIVA') throw new ApiError('TIENDA_INACTIVA', 'La tienda está dada de baja')
      }
      // ponytail: el mock no envía el código del doble factor; siempre es 123456
      ingresosPendientes.set(u.usuario, { usuarioId: u.id, nombre: u.nombre, rol: u.rol, tiendaId: u.tiendaId, token: `mock-${u.id}` })
      const correo = u.correo ? enmascarar(u.correo) : 'tu correo'
      throw new ApiError('CODIGO_ENVIADO', `Enviamos un código a ${correo}`, { correo })
    },
    async verificarIngreso(dni, codigo) {
      await delay(400)
      const s = ingresosPendientes.get(dni)
      if (!s) throw new ApiError('CODIGO_VENCIDO', 'El código venció. Vuelve a ingresar con tu DNI y contraseña.')
      if (codigo !== '123456') throw new ApiError('CODIGO_INVALIDO', 'Código incorrecto', { codigo: 'En modo sin conexión el código es 123456' })
      ingresosPendientes.delete(dni)
      return s
    },
    async reenviarCodigoIngreso(dni) {
      await delay(400)
      if (!ingresosPendientes.has(dni)) throw new ApiError('CODIGO_VENCIDO', 'El código venció. Vuelve a ingresar con tu DNI y contraseña.')
      const correo = db.usuarios.find((u) => u.usuario === dni && u.correo)?.correo
      return { correo: correo ? enmascarar(correo) : 'tu correo' }
    },
    async registrarCliente({ dni, nombres, apellidos, fechaNacimiento, correo, celular, password }) {
      await delay(500)
      if (db.usuarios.some((u) => u.usuario === dni && u.rol === 'CLIENTE')) {
        throw new ApiError('DNI_REGISTRADO', 'DNI ya registrado', { dni: 'Este DNI ya tiene una cuenta de cliente' })
      }
      assertCorreoLibre(correo, dni)
      db.usuarios.push({ id: nextId('u'), usuario: dni, password, nombre: `${nombres} ${apellidos}`, rol: 'CLIENTE', correo, celular, fechaNacimiento })
      save()
      return { correo: enmascarar(correo) }
    },
    // ponytail: el mock no envía correos ni bloquea el ingreso sin confirmar; el código siempre es 123456
    async verificarCorreo(_dni, codigo) {
      await delay(400)
      if (codigo !== '123456') throw new ApiError('CODIGO_INVALIDO', 'Código incorrecto', { codigo: 'En modo sin conexión el código es 123456' })
    },
    async reenviarCodigo(dni) {
      await delay(400)
      const correo = db.usuarios.find((u) => u.usuario === dni.trim() && u.correo)?.correo
      if (!correo) throw new ApiError('SIN_CUENTA', 'DNI sin cuenta', { dni: 'Este DNI no tiene una cuenta en Kipu' })
      return { correo: enmascarar(correo) }
    },
    async recuperar(dni) {
      await delay(500)
      const correo = db.usuarios.find((u) => u.usuario === dni.trim() && u.correo)?.correo
      if (!db.usuarios.some((u) => u.usuario === dni.trim())) throw new ApiError('SIN_CUENTA', 'DNI sin cuenta', { dni: 'Este DNI no tiene una cuenta en Kipu' })
      // ponytail: el mock no envía correos; con Supabase llega el enlace de verdad
      return { correo: correo ? enmascarar(correo) : 'tu correo' }
    },
    async cambiarPassword() {
      await delay(300)
      throw new ApiError('SIN_ENLACE', 'El cambio de contraseña con enlace solo funciona con la base de datos real (Supabase)')
    },
    async logout() {
      await delay(100)
    },
  },

  postulaciones: {
    async enviar(input) {
      await delay(500)
      const dni = input.dni.trim()
      if (db.usuarios.some((u) => u.usuario === dni && u.rol === 'ADMIN_NEGOCIO'))
        throw new ApiError('DNI_REGISTRADO', 'DNI ya registrado', { dni: 'Este DNI ya administra una tienda' })
      if (db.postulaciones.some((p) => p.dni === dni))
        throw new ApiError('SOLICITUD_PENDIENTE', 'Ya hay una solicitud en revisión', { dni: 'Ya hay una solicitud en revisión con este DNI' })
      // Si ya es cliente, su contraseña actual prueba que el DNI es suyo (y sigue siendo su única contraseña)
      const actual = passwordDe(dni)
      if (actual !== undefined && actual !== input.password)
        throw new ApiError('PASSWORD_ACTUAL', 'Ingresa tu contraseña actual', { password: 'Ya tienes cuenta en Kipu: ingresa tu contraseña actual' })
      assertCorreoLibre(input.correo, dni)
      const { nombres, apellidos, correo, celular, negocio, ruc, rubro, ciudad, distrito, direccion, password } = input
      db.postulaciones.push({
        id: nextId('p'),
        fecha: todayISO(),
        nombres, apellidos, dni, correo, celular, negocio, ruc: ruc || undefined, rubro, ciudad, distrito, direccion, password,
      })
      save()
    },
    async list() {
      requireSesion('ADMIN_SISTEMA')
      await delay()
      // Las más antiguas primero: se atienden en orden de llegada
      return db.postulaciones.map(sinPassword).sort((a, b) => a.fecha.localeCompare(b.fecha))
    },
    async get(id) {
      requireSesion('ADMIN_SISTEMA')
      await delay()
      return sinPassword(db.postulaciones.find((x) => x.id === id) ?? notFound())
    },
    async aceptar(id) {
      requireSesion('ADMIN_SISTEMA')
      await delay(500)
      const p = db.postulaciones.find((x) => x.id === id) ?? notFound()
      assertUsuarioLibre(p.dni, 'ADMIN_NEGOCIO')
      const tienda: Tienda = {
        id: nextId('t'),
        nombre: p.negocio,
        rubro: p.rubro,
        ruc: p.ruc,
        correo: p.correo,
        ciudad: p.ciudad,
        distrito: p.distrito,
        direccion: p.direccion,
        telefono: p.celular,
        estado: 'ACTIVA',
        adminUsuario: p.dni,
      }
      db.tiendas.push(tienda)
      crearAdmin(p.dni, p.password, `${p.nombres} ${p.apellidos}`, tienda.id, { correo: p.correo, celular: p.celular })
      db.postulaciones = db.postulaciones.filter((x) => x.id !== id)
      // Pendiente: correo de aceptación al responsable
      save()
      return clone(tienda)
    },
    async denegar(id) {
      requireSesion('ADMIN_SISTEMA')
      await delay(400)
      if (!db.postulaciones.some((x) => x.id === id)) notFound()
      db.postulaciones = db.postulaciones.filter((x) => x.id !== id)
      // ponytail: el mock no envía el correo con el motivo; con Supabase sí llega
      save()
    },
  },

  tiendas: {
    async list(q) {
      requireSesion('ADMIN_SISTEMA')
      await delay()
      const term = q?.trim().toLowerCase()
      return clone(db.tiendas.filter((t) => !term || `${t.nombre} ${t.rubro} ${t.direccion ?? ''} ${t.distrito ?? ''} ${t.ciudad ?? ''}`.toLowerCase().includes(term)))
    },
    async get(id) {
      requireSesion('ADMIN_SISTEMA')
      await delay()
      return clone(db.tiendas.find((t) => t.id === id) ?? notFound())
    },
    async create(input, cred) {
      requireSesion('ADMIN_SISTEMA')
      await delay(500)
      assertUsuarioLibre(cred.usuario, 'ADMIN_NEGOCIO')
      const tienda = { ...input, id: nextId('t'), estado: 'ACTIVA' as const, adminUsuario: cred.usuario }
      db.tiendas.push(tienda)
      crearAdmin(cred.usuario, cred.password, input.nombre, tienda.id)
      save()
      return clone(tienda)
    },
    async update(id, input) {
      requireSesion('ADMIN_SISTEMA')
      await delay(400)
      const t = db.tiendas.find((x) => x.id === id) ?? notFound()
      Object.assign(t, input)
      save()
      return clone(t)
    },
    async setEstado(id, estado) {
      requireSesion('ADMIN_SISTEMA')
      await delay(350)
      const t = db.tiendas.find((x) => x.id === id) ?? notFound()
      t.estado = estado
      save()
      return clone(t)
    },
    async setCredenciales(id, cred) {
      requireSesion('ADMIN_SISTEMA')
      await delay(400)
      const t = db.tiendas.find((x) => x.id === id) ?? notFound()
      const u = db.usuarios.find((x) => x.rol === 'ADMIN_NEGOCIO' && x.tiendaId === id)
      assertUsuarioLibre(cred.usuario, 'ADMIN_NEGOCIO', u?.id)
      if (u) u.usuario = cred.usuario
      else crearAdmin(cred.usuario, cred.password, t.nombre, id)
      // Una contraseña por persona: cambia en todas sus cuentas (negocio y cliente)
      for (const x of db.usuarios) if (x.usuario === cred.usuario) x.password = cred.password
      t.adminUsuario = cred.usuario
      save()
      return clone(t)
    },
  },

  catalogo: {
    async list({ tipo, q, soloActivos }) {
      const tiendaId = tiendaActual()
      await delay()
      const term = q?.trim().toLowerCase()
      return clone(
        db.items
          .filter((i) => i.tiendaId === tiendaId && i.tipo === tipo)
          .filter((i) => !soloActivos || i.estado === 'ACTIVO')
          .filter((i) => !term || i.nombre.toLowerCase().includes(term))
          .map(({ tiendaId: _t, ...i }) => i as ItemCatalogo),
      )
    },
    async get(id) {
      const tiendaId = tiendaActual()
      await delay()
      const { tiendaId: _t, ...item } = db.items.find((i) => i.id === id && i.tiendaId === tiendaId) ?? notFound()
      return clone(item as ItemCatalogo)
    },
    async create(input) {
      const tiendaId = tiendaActual()
      await delay(450)
      const item = { ...input, id: nextId('i'), tiendaId } as ItemCatalogo & { tiendaId: string }
      db.items.push(item)
      save()
      const { tiendaId: _t, ...rest } = item
      return clone(rest as ItemCatalogo)
    },
    async update(id, input) {
      const tiendaId = tiendaActual()
      await delay(400)
      const idx = db.items.findIndex((i) => i.id === id && i.tiendaId === tiendaId)
      if (idx < 0) notFound()
      db.items[idx] = { ...input, id, tiendaId } as ItemCatalogo & { tiendaId: string }
      save()
      return clone({ ...input, id } as ItemCatalogo)
    },
    async setEstado(id, estado) {
      const tiendaId = tiendaActual()
      await delay(300)
      const item = db.items.find((i) => i.id === id && i.tiendaId === tiendaId) ?? notFound()
      item.estado = estado
      save()
      const { tiendaId: _t, ...rest } = item
      return clone(rest as ItemCatalogo)
    },
    async remove(id) {
      const tiendaId = tiendaActual()
      await delay(350)
      const idx = db.items.findIndex((i) => i.id === id && i.tiendaId === tiendaId)
      if (idx < 0) notFound()
      db.items.splice(idx, 1)
      save()
    },
  },

  clientes: {
    async list(q) {
      const tiendaId = tiendaActual()
      await delay()
      const term = q?.trim().toLowerCase()
      return db.clientes
        .filter((c) => c.tiendaId === tiendaId)
        .filter((c) => !term || `${c.nombre} ${c.documento}`.toLowerCase().includes(term))
        .map(toCliente)
    },
    async get(id) {
      await delay()
      return toCliente(clienteDeTienda(id))
    },
    /** Registro del cliente en esta tienda. No crea su acceso: el cliente se registra por su cuenta con el mismo DNI. */
    async create(input) {
      const tiendaId = tiendaActual()
      await delay(450)
      const cli = nuevoCliente(input, tiendaId, nextId('c'))
      db.clientes.push(cli)
      save()
      return toCliente(cli)
    },
    async update(id, input) {
      await delay(400)
      const cli = clienteDeTienda(id)
      Object.assign(cli, input, { nombre: `${input.nombres} ${input.apellidos}` })
      save()
      return toCliente(cli)
    },
    async listCompras(clienteId) {
      const cli = clienteDeTienda(clienteId)
      await delay()
      return db.compras
        .filter((c) => c.clienteId === cli.id)
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .map(toCompra)
    },
  },

  compras: {
    async simular(draft) {
      // Un cliente nuevo se valida pero no se guarda: simular nunca registra nada
      const cli = draft.clienteNuevo ? nuevoCliente(draft.clienteNuevo, tiendaActual(), 'nuevo') : clienteDeTienda(draft.clienteId)
      await delay(600)
      validarDraft(cli, draft)
      return simulacion(cli, draft)
    },
    async registrar(draft) {
      const tiendaId = tiendaActual()
      const cli = draft.clienteNuevo ? nuevoCliente(draft.clienteNuevo, tiendaId, nextId('c')) : clienteDeTienda(draft.clienteId)
      await delay(600)
      validarDraft(cli, draft)
      // El cliente nuevo se crea recién aquí, junto con su primera compra
      if (draft.clienteNuevo) db.clientes.push(cli)
      const sim = simulacion(cli, draft)
      const compra: MockCompra = {
        id: nextId('k'),
        tiendaId,
        clienteId: cli.id,
        condiciones: clone(cli.condiciones),
        fecha: draft.fecha,
        items: draft.items,
        total: sim.capital,
        moneda: sim.moneda,
        modalidad: draft.modalidad,
        plazo: draft.modalidad === 'EN_MESES' ? sim.plazo : undefined,
        estado: 'VIGENTE',
        fechaCorte: sim.fechaCorte,
        fechaPago: sim.fechaPago,
        periodoGracia: sim.periodoGracia,
        cuota: sim.cuota,
        interesPrevio: sim.interesPrevio,
        cronograma: sim.cronograma.map(({ estado: _e, ...q }) => q),
        cuotasPagadas: 0,
      }
      db.compras.push(compra)
      // Stock simple: solo se descuenta en productos
      for (const it of draft.items) {
        const item = db.items.find((i) => i.id === it.itemId)
        if (item?.tipo === 'PRODUCTO') item.stock = Math.max(0, item.stock - it.cantidad)
      }
      save()
      return toCompra(compra)
    },
    async getPlan(compraId) {
      const s = requireSesion()
      await delay()
      const c = db.compras.find((x) => x.id === compraId) ?? notFound()
      const permitido = s.rol === 'ADMIN_NEGOCIO' ? c.tiendaId === s.tiendaId : s.rol === 'CLIENTE' && misRegistros().some((r) => r.id === c.clienteId)
      if (!permitido) notFound()
      return planDe(c)
    },
  },

  cobranza: {
    async listCuentasPorCobrar() {
      const tiendaId = tiendaActual()
      await delay()
      return db.clientes
        .filter((c) => c.tiendaId === tiendaId)
        .map((c): CuentaPorCobrar | null => {
          const d = desglose(c)
          if (!gtMoney(d.total, '0')) return null
          const cli = toCliente(c)
          return { cliente: { id: cli.id, nombre: cli.nombre, documento: cli.documento, estado: cli.estado }, moneda: d.moneda, total: d.total, diasMora: d.diasMora }
        })
        .filter((x): x is CuentaPorCobrar => x !== null)
    },
    async getDeuda(clienteId) {
      await delay()
      return desglose(clienteDeTienda(clienteId))
    },
    async getEstadoCuenta(clienteId) {
      await delay()
      return estadoCuenta(clienteDeTienda(clienteId))
    },
    async previewPago(clienteId) {
      await delay()
      const d = desglose(clienteDeTienda(clienteId))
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
    async registrarPago(clienteId) {
      const tiendaId = tiendaActual()
      const cli = clienteDeTienda(clienteId)
      await delay(650)
      const d = desglose(cli)
      if (!gtMoney(d.total, '0')) throw new ApiError('SIN_DEUDA', 'El cliente no tiene deuda')
      const pago: Pago & { tiendaId: string } = {
        id: nextId('p'),
        tiendaId,
        clienteId,
        clienteNombre: cli.nombre,
        fecha: todayISO(),
        moneda: d.moneda,
        aplicado: [
          { concepto: 'MORA', monto: d.interesMoratorio },
          { concepto: 'INTERES', monto: d.interesCompensatorio },
          { concepto: 'CAPITAL', monto: d.capital },
        ],
        total: d.total,
      }
      for (const c of comprasVigentes(cli.id)) {
        c.estado = 'PAGADA'
        c.cuotasPagadas = c.cronograma.length
      }
      db.pagos.push(pago)
      save()
      const { tiendaId: _t, ...rest } = pago
      return clone(rest)
    },
    async getPago(pagoId) {
      const tiendaId = tiendaActual()
      await delay()
      const { tiendaId: t, ...pago } = db.pagos.find((p) => p.id === pagoId) ?? notFound()
      if (t !== tiendaId) notFound()
      return clone(pago)
    },
  },

  inicio: {
    async resumen() {
      const tiendaId = tiendaActual()
      await delay()
      const clientes = db.clientes.filter((c) => c.tiendaId === tiendaId)
      const hoy = todayISO()
      const t = db.tiendas.find((x) => x.id === tiendaId) ?? notFound()
      return {
        tienda: { nombre: t.nombre, rubro: t.rubro },
        moneda: 'PEN',
        porCobrar: sumMoney(clientes.map((c) => desglose(c).total)),
        clientesEnMora: clientes.filter((c) => desglose(c).diasMora > 0).length,
        comprasHoy: db.compras.filter((c) => c.tiendaId === tiendaId && c.fecha === hoy).length,
        proximosPagos: clientes
          .flatMap((cli) => {
            const cuota = comprasVigentes(cli.id)
              .flatMap((c) => cuotasConEstado(c))
              .filter((q) => q.estado !== 'PAGADA' && q.fechaVencimiento >= hoy)
              .sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento))[0]
            return cuota ? [{ clienteId: cli.id, cliente: cli.nombre, monto: cuota.cuota, fecha: cuota.fechaVencimiento }] : []
          })
          .sort((a, b) => a.fecha.localeCompare(b.fecha)),
      }
    },
  },

  miCuenta: {
    async resumen() {
      const registros = misRegistros()
      await delay()
      return {
        cuentas: registros.map((cli) => {
          const t = db.tiendas.find((x) => x.id === cli.tiendaId)!
          const proximo = comprasVigentes(cli.id)
            .flatMap((c) => cuotasConEstado(c))
            .filter((q) => q.estado !== 'PAGADA')
            .map((q) => q.fechaVencimiento)
            .sort()[0]
          return {
            cliente: toCliente(cli),
            tienda: { nombre: t.nombre, rubro: t.rubro, direccion: t.direccion, distrito: t.distrito, ciudad: t.ciudad, telefono: t.telefono },
            proximoPago: proximo,
          }
        }),
      }
    },
    async compras() {
      const ids = misRegistros().map((c) => c.id)
      await delay()
      return db.compras
        .filter((c) => ids.includes(c.clienteId))
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .map(conTienda)
    },
    async planes() {
      const ids = misRegistros().map((c) => c.id)
      await delay()
      return db.compras
        .filter((c) => ids.includes(c.clienteId) && c.modalidad === 'EN_MESES')
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .map((c) => {
          const plan = planDe(c)
          return { ...plan, compra: { ...plan.compra, tienda: nombreTienda(c.tiendaId) } }
        })
    },
    async estadoCuenta() {
      const registros = misRegistros()
      await delay()
      return registros.map((cli) => ({ ...estadoCuenta(cli), tienda: nombreTienda(cli.tiendaId) }))
    },
  },
}
