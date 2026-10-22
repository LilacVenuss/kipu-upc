// Admin Negocio: simular y registrar una compra al crédito.
// Toma precios, stock y condiciones de la base (no del navegador) y calcula con _shared/credito.ts.
// "Registrar" guarda todo junto (cliente nuevo, compra, ítems, cuotas y stock) con registrar_compra.
import Decimal from 'decimal.js'
import { calcularCredito, toMoney } from '../_shared/credito.ts'
import { admin, exigirTienda, ok } from '../_shared/db.ts'
import { deudaDe } from '../_shared/deuda.ts'
import { ApiError, type Body, exigir, hoyLima, id, mayorDeEdad, noEncontrado, RE, servir, texto } from '../_shared/http.ts'

const CONDICIONES =
  'moneda, tipo_tasa, periodo_tasa, capitalizacion, tasa, tipo_tasa_moratoria, periodo_tasa_moratoria, capitalizacion_moratoria, tasa_moratoria, limite_credito, max_meses, dia_corte, dia_pago'

interface Cond {
  moneda: string
  tipo_tasa: 'NOMINAL' | 'EFECTIVA'
  periodo_tasa: 'ANUAL' | 'MENSUAL'
  capitalizacion: 'DIARIA' | 'MENSUAL' | null
  tasa: number | string
  tipo_tasa_moratoria: string
  periodo_tasa_moratoria: string
  capitalizacion_moratoria: string | null
  tasa_moratoria: number | string
  limite_credito: number | string
  max_meses: number
  dia_corte: number
  dia_pago: number
}

const uno = <T>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v)
const positivo = (v: string, decimales: string) => new RegExp(`^\\d+(\\.\\d{1,${decimales}})?$`).test(v) && new Decimal(v).gt(0)

/** Cliente registrado dentro de la compra (ClienteInput del front): se valida aquí y se guarda solo al registrar. */
function validarNuevo(c: Body, tiendaId: string) {
  const k = (c.condiciones ?? {}) as Body
  const documento = texto(c.documento)
  const telefono = texto(c.telefono)
  exigir(texto(c.nombres).length > 0, 'nombres', 'Ingresa los nombres')
  exigir(texto(c.apellidos).length > 0, 'apellidos', 'Ingresa los apellidos')
  exigir(mayorDeEdad(texto(c.fechaNacimiento)), 'fechaNacimiento', 'Debe ser mayor de 18 años')
  exigir(RE.documento.test(documento), 'documento', 'Documento de 8 a 12 dígitos')
  exigir(!telefono || RE.telefono.test(telefono), 'telefono', 'Teléfono no válido')
  exigir(['PEN', 'USD'].includes(k.moneda), 'moneda', 'Moneda no válida')
  for (const [tipo, periodo, cap, tasa] of [['tipoTasa', 'periodoTasa', 'capitalizacion', 'tasa'], ['tipoTasaMoratoria', 'periodoTasaMoratoria', 'capitalizacionMoratoria', 'tasaMoratoria']]) {
    exigir(['NOMINAL', 'EFECTIVA'].includes(k[tipo]), tipo, 'Tipo de tasa no válido')
    exigir(['ANUAL', 'MENSUAL'].includes(k[periodo]), periodo, 'Período no válido')
    exigir(k[tipo] === 'EFECTIVA' || ['DIARIA', 'MENSUAL'].includes(k[cap]), cap, 'Elige la capitalización')
    exigir(positivo(String(k[tasa] ?? ''), '12'), tasa, 'Debe ser mayor a 0')
  }
  exigir(positivo(String(k.limiteCredito ?? ''), '2'), 'limiteCredito', 'Monto mayor a 0 con hasta 2 decimales')
  exigir(Number.isInteger(k.maxMeses) && k.maxMeses >= 1, 'maxMeses', 'Mínimo 1 mes')
  for (const dia of ['diaCorte', 'diaPago']) exigir(Number.isInteger(k[dia]) && k[dia] >= 1 && k[dia] <= 28, dia, 'Día del 1 al 28')
  exigir(k.diaCorte !== k.diaPago, 'diaPago', 'Debe ser distinto al día de corte')

  const cliente: Cond & { tienda_id: string; dni: string } = {
    tienda_id: tiendaId,
    dni: documento,
    moneda: k.moneda,
    tipo_tasa: k.tipoTasa,
    periodo_tasa: k.periodoTasa,
    capitalizacion: k.tipoTasa === 'NOMINAL' ? k.capitalizacion : null,
    tasa: String(k.tasa),
    tipo_tasa_moratoria: k.tipoTasaMoratoria,
    periodo_tasa_moratoria: k.periodoTasaMoratoria,
    capitalizacion_moratoria: k.tipoTasaMoratoria === 'NOMINAL' ? k.capitalizacionMoratoria : null,
    tasa_moratoria: String(k.tasaMoratoria),
    limite_credito: String(k.limiteCredito),
    max_meses: k.maxMeses,
    dia_corte: k.diaCorte,
    dia_pago: k.diaPago,
  }
  const persona = {
    dni: documento,
    nombres: texto(c.nombres),
    apellidos: texto(c.apellidos),
    fecha_nacimiento: texto(c.fechaNacimiento),
    celular: telefono || null,
    direccion: texto(c.direccion) || null,
  }
  return { persona, cliente }
}

/** Valida el borrador y calcula la simulación. Nada se guarda aquí. */
async function preparar(d: Body, tiendaId: string) {
  const hoy = hoyLima()
  let cond: Cond
  let clienteId: string | null = null
  let nuevo: ReturnType<typeof validarNuevo> | null = null
  let capitalAdeudado = '0.00'

  if (d.clienteNuevo) {
    nuevo = validarNuevo(d.clienteNuevo as Body, tiendaId)
    const existe = ok(await admin.from('cliente').select('id').eq('tienda_id', tiendaId).eq('dni', nuevo.cliente.dni).maybeSingle())
    if (existe) throw new ApiError('DOCUMENTO_EXISTE', 'Documento ya registrado', { documento: 'Este DNI ya es cliente de la tienda' })
    cond = nuevo.cliente
  } else {
    clienteId = id(d.clienteId)
    const row = ok(await admin.from('cliente').select(`${CONDICIONES}, mora`).eq('id', clienteId).eq('tienda_id', tiendaId).maybeSingle()) as (Cond & { mora: number }) | null
    if (!row) throw noEncontrado()
    const deuda = await deudaDe(clienteId, hoy)
    // Cualquier cuota vencida sin pagar (o mora cargada) bloquea las compras en esta tienda
    if (deuda.vencida || Number(row.mora) > 0) throw new ApiError('CLIENTE_EN_MORA', 'El cliente tiene una deuda vencida o en mora: debe regularizarla antes de comprar')
    cond = row
    capitalAdeudado = deuda.capital
  }

  // Ítems: precios, stock y modalidades se leen de la base
  const pedidos = (Array.isArray(d.items) ? d.items : []) as Body[]
  if (pedidos.length === 0) throw new ApiError('SIN_ITEMS', 'Agrega al menos un ítem')
  const filas = ok(
    await admin
      .from('item_catalogo')
      .select('id, tipo, nombre, precio_credito, estado, producto(stock), item_modalidad(modalidad)')
      .eq('tienda_id', tiendaId)
      .in('id', pedidos.map((p) => texto(p.itemId))),
  ) as unknown as { id: string; tipo: string; nombre: string; precio_credito: number; estado: string; producto: { stock: number } | { stock: number }[] | null; item_modalidad: { modalidad: string }[] }[]

  const modalidad = d.modalidad
  if (!['AL_CORTE', 'EN_MESES'].includes(modalidad)) throw new ApiError('MODALIDAD', 'Elige una modalidad')
  const porItem = new Map<string, number>()
  const lineas = pedidos.map((p) => {
    const item = filas.find((f) => f.id === texto(p.itemId))
    const nombre = item?.nombre ?? texto(p.nombre)
    if (!item || item.estado !== 'ACTIVO') throw new ApiError('ITEM_NO_DISPONIBLE', `${nombre} ya no está disponible`)
    if (!Number.isInteger(p.cantidad) || p.cantidad < 1) throw new ApiError('CANTIDAD', `Cantidad no válida de ${nombre}`)
    porItem.set(item.id, (porItem.get(item.id) ?? 0) + p.cantidad)
    if (item.tipo === 'PRODUCTO' && porItem.get(item.id)! > (uno(item.producto)?.stock ?? 0)) throw new ApiError('SIN_STOCK', `Stock insuficiente de ${nombre}`)
    if (!item.item_modalidad.some((m) => m.modalidad === modalidad)) throw new ApiError('MODALIDAD', `${nombre} no permite esta modalidad`)
    const precio = toMoney(item.precio_credito)
    return { item_id: item.id, nombre: item.nombre, tipo: item.tipo, cantidad: p.cantidad as number, precio_credito: precio, subtotal: toMoney(new Decimal(precio).times(p.cantidad)) }
  })

  const capital = toMoney(lineas.reduce((s, l) => s.plus(l.subtotal), new Decimal(0)))
  const disponible = Decimal.max(0, new Decimal(cond.limite_credito).minus(capitalAdeudado))
  if (new Decimal(capital).gt(disponible)) throw new ApiError('LIMITE_EXCEDIDO', 'Supera el crédito disponible')

  let plazo: number | null = null
  if (modalidad === 'EN_MESES') {
    plazo = d.plazoMeses
    if (!Number.isInteger(plazo) || plazo! < 1 || plazo! > cond.max_meses) throw new ApiError('PLAZO_INVALIDO', 'Plazo fuera del máximo', { plazoMeses: 'Plazo fuera del máximo' })
  }

  const k = { tipoTasa: cond.tipo_tasa, periodoTasa: cond.periodo_tasa, capitalizacion: cond.capitalizacion ?? undefined, tasa: String(cond.tasa), diaCorte: cond.dia_corte, diaPago: cond.dia_pago }
  const r = calcularCredito(capital, k, hoy, plazo)
  const simulacion = {
    moneda: cond.moneda,
    modalidad,
    capital,
    tipoTasa: k.tipoTasa,
    periodoTasa: k.periodoTasa,
    tasa: k.tasa,
    plazo: plazo ?? 1,
    fechaCompra: hoy,
    fechaCorte: r.fechaCorte,
    fechaPago: r.fechaPago,
    periodoGracia: r.diasPrevios,
    interesPrevio: r.interesPrevio,
    interes: r.interes,
    total: r.total,
    cuota: r.cronograma[0].cuota,
    cronograma: r.cronograma.map((q, i) => ({ ...q, estado: i === 0 ? 'PROXIMA' : 'PENDIENTE' })),
  }
  return { hoy, cond, clienteId, nuevo, lineas, capital, plazo, r, simulacion }
}

async function registrar(d: Body, tiendaId: string) {
  const p = await preparar(d, tiendaId)
  const { cond } = p
  const { data: compraId, error } = await admin.rpc('registrar_compra', {
    p: {
      cliente_id: p.clienteId,
      cliente_nuevo: p.nuevo,
      compra: {
        fecha: p.hoy,
        total: p.capital,
        moneda: cond.moneda,
        modalidad: d.modalidad,
        plazo: p.plazo,
        fecha_corte: p.r.fechaCorte,
        fecha_pago: p.r.fechaPago,
        interes_previo: p.r.interesPrevio,
        tipo_tasa: cond.tipo_tasa,
        periodo_tasa: cond.periodo_tasa,
        capitalizacion: cond.capitalizacion,
        tasa: cond.tasa,
        tipo_tasa_moratoria: cond.tipo_tasa_moratoria,
        periodo_tasa_moratoria: cond.periodo_tasa_moratoria,
        capitalizacion_moratoria: cond.capitalizacion_moratoria,
        tasa_moratoria: cond.tasa_moratoria,
      },
      items: p.lineas,
      cuotas: p.r.cronograma.map((q) => ({ numero: q.numero, fecha_vencimiento: q.fechaVencimiento, interes: q.interes, amortizacion: q.amortizacion, saldo: q.saldo })),
    },
  })
  if (error) {
    if (error.message.startsWith('SIN_STOCK:')) throw new ApiError('SIN_STOCK', `Stock insuficiente de ${error.message.slice(10)}`)
    if (error.code === '23505') throw new ApiError('DOCUMENTO_EXISTE', 'Documento ya registrado', { documento: 'Este DNI ya es cliente de la tienda' })
    throw error
  }
  const compra = ok(await admin.from('compra').select('cliente_id').eq('id', compraId).single())
  return {
    id: compraId,
    clienteId: compra.cliente_id,
    fecha: p.hoy,
    items: p.lineas.map((l) => ({ itemId: l.item_id, nombre: l.nombre, tipo: l.tipo, cantidad: l.cantidad, precioCredito: l.precio_credito, subtotal: l.subtotal })),
    total: p.capital,
    moneda: cond.moneda,
    modalidad: d.modalidad,
    plazo: p.plazo ?? undefined,
    estado: 'VIGENTE',
  }
}

servir(async (b, req) => {
  const { tiendaId } = await exigirTienda(req)
  const draft = (b.draft ?? {}) as Body
  if (b.accion === 'simular') return (await preparar(draft, tiendaId)).simulacion
  if (b.accion === 'registrar') return registrar(draft, tiendaId)
  throw new ApiError('ACCION', 'Acción no válida')
})
