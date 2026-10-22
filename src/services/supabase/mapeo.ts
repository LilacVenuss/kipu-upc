/**
 * Filas de Supabase → modelos de la app, y lo que se calcula (deuda, estado, cuotas) en vez de guardarse.
 * Mismas reglas que la versión mock: en mora si hay una cuota vencida sin pagar; el interés moratorio se calcula (moraPendiente).
 */
import type {
  Capitalizacion,
  Cliente,
  Compra,
  Cuota,
  DesgloseDeuda,
  EstadoCuenta,
  ItemCatalogo,
  ModalidadCredito,
  Moneda,
  PeriodoTasa,
  PlanPagos,
  Postulacion,
  Tienda,
  TipoItem,
  TipoTasa,
} from '@/models'
import { cicloDeCompra, dias360, moraPendiente } from '@/shared/lib/credito'
import { Decimal, gtMoney, sumMoney, toMoney } from '@/shared/lib/decimal'

/* ---------- Filas (columnas tal como vienen de la base; numeric llega como number) ---------- */

export interface FilaPersona {
  dni: string
  usuario_id: string | null
  nombres: string
  apellidos: string
  fecha_nacimiento: string | null
  correo: string | null
  celular: string | null
  direccion: string | null
}

export interface FilaCuota {
  numero: number
  fecha_vencimiento: string
  interes: number
  amortizacion: number
  saldo: number
}

export interface FilaCompraItem {
  linea: number
  item_id: string | null
  nombre: string
  tipo: TipoItem
  cantidad: number
  precio_credito: number
}

export interface FilaCompra {
  id: string
  cliente_id: string
  pago_id: string | null
  fecha: string
  total: number
  moneda: Moneda
  modalidad: ModalidadCredito
  plazo: number | null
  fecha_corte: string
  fecha_pago: string
  interes_previo: number | null
  tipo_tasa: TipoTasa
  periodo_tasa: PeriodoTasa
  tasa: number
  tipo_tasa_moratoria: TipoTasa
  periodo_tasa_moratoria: PeriodoTasa
  capitalizacion_moratoria: Capitalizacion | null
  tasa_moratoria: number
  compra_item: FilaCompraItem[]
  cuota: FilaCuota[]
}

export interface FilaCliente {
  id: string
  tienda_id: string
  dni: string
  moneda: Moneda
  tipo_tasa: TipoTasa
  periodo_tasa: PeriodoTasa
  capitalizacion: Capitalizacion | null
  tasa: number
  tipo_tasa_moratoria: TipoTasa
  periodo_tasa_moratoria: PeriodoTasa
  capitalizacion_moratoria: Capitalizacion | null
  tasa_moratoria: number
  limite_credito: number
  max_meses: number
  dia_corte: number
  dia_pago: number
  persona: FilaPersona
  compra: FilaCompra[]
}

export interface FilaTienda {
  id: string
  nombre: string
  rubro: string
  ruc: string | null
  correo: string | null
  ciudad: string | null
  distrito: string | null
  direccion: string | null
  telefono: string | null
  estado: Tienda['estado']
  cuenta?: { dni: string; rol: string }[]
}

export interface FilaItem {
  id: string
  tipo: TipoItem
  nombre: string
  descripcion: string | null
  imagen_url: string | null
  proveedor: string | null
  precio_contado: number
  precio_credito: number
  estado: ItemCatalogo['estado']
  producto: { marca: string | null; unidad_medida: string; stock: number } | null
  item_modalidad: { modalidad: ModalidadCredito }[]
}

export const SEL_COMPRA =
  'id, cliente_id, pago_id, fecha, total, moneda, modalidad, plazo, fecha_corte, fecha_pago, interes_previo, tipo_tasa, periodo_tasa, tasa, ' +
  'tipo_tasa_moratoria, periodo_tasa_moratoria, capitalizacion_moratoria, tasa_moratoria, ' +
  'compra_item(linea, item_id, nombre, tipo, cantidad, precio_credito), cuota(numero, fecha_vencimiento, interes, amortizacion, saldo)'
export const SEL_CLIENTE = `*, persona(dni, usuario_id, nombres, apellidos, fecha_nacimiento, correo, celular, direccion), compra(${SEL_COMPRA})`
export const SEL_ITEM = '*, producto(marca, unidad_medida, stock), item_modalidad(modalidad)'

const opcional = <T>(v: T | null) => v ?? undefined
const nombreDe = (p: Pick<FilaPersona, 'nombres' | 'apellidos'>) => `${p.nombres} ${p.apellidos}`

/* ---------- Compras y cuotas ---------- */

/** Pagada si la compra tiene pago; vencida si ya pasó su fecha; la siguiente por vencer es la PRÓXIMA. */
export function cuotasDe(c: FilaCompra, hoy: string): Cuota[] {
  let proximaMarcada = false
  return [...c.cuota]
    .sort((a, b) => a.numero - b.numero)
    .map((q) => {
      const base = {
        numero: q.numero,
        fechaVencimiento: q.fecha_vencimiento,
        cuota: toMoney(new Decimal(q.interes).plus(q.amortizacion)),
        interes: toMoney(q.interes),
        amortizacion: toMoney(q.amortizacion),
        saldo: toMoney(q.saldo),
      }
      if (c.pago_id) return { ...base, estado: 'PAGADA' as const }
      if (q.fecha_vencimiento < hoy) return { ...base, estado: 'VENCIDA' as const }
      if (!proximaMarcada) {
        proximaMarcada = true
        return { ...base, estado: 'PROXIMA' as const }
      }
      return { ...base, estado: 'PENDIENTE' as const }
    })
}

export function compraDe(c: FilaCompra, tienda?: string): Compra {
  return {
    id: c.id,
    clienteId: c.cliente_id,
    tienda,
    fecha: c.fecha,
    items: [...c.compra_item]
      .sort((a, b) => a.linea - b.linea)
      .map((i) => ({
        itemId: i.item_id ?? '',
        nombre: i.nombre,
        tipo: i.tipo,
        cantidad: i.cantidad,
        precioCredito: toMoney(i.precio_credito),
        subtotal: toMoney(new Decimal(i.precio_credito).times(i.cantidad)),
      })),
    total: toMoney(c.total),
    moneda: c.moneda,
    modalidad: c.modalidad,
    plazo: opcional(c.plazo),
    estado: c.pago_id ? 'PAGADA' : 'VIGENTE',
  }
}

export function planDe(c: FilaCompra, hoy: string, tienda?: string): PlanPagos {
  const cronograma = cuotasDe(c, hoy)
  const total = sumMoney(cronograma.map((q) => q.cuota))
  return {
    compra: compraDe(c, tienda),
    resumen: {
      moneda: c.moneda,
      modalidad: c.modalidad,
      capital: toMoney(c.total),
      tipoTasa: c.tipo_tasa,
      periodoTasa: c.periodo_tasa,
      tasa: String(c.tasa),
      plazo: c.plazo ?? 1,
      fechaCompra: c.fecha,
      fechaCorte: c.fecha_corte,
      fechaPago: c.fecha_pago,
      periodoGracia: Math.max(0, dias360(c.fecha, c.fecha_pago)),
      interesPrevio: toMoney(c.interes_previo ?? 0),
      interes: toMoney(new Decimal(total).minus(c.total)),
      total,
      cuota: cronograma[0]?.cuota ?? '0.00',
      cronograma,
    },
  }
}

/* ---------- Deuda y cliente ---------- */

export const vigentes = (cli: FilaCliente) => cli.compra.filter((c) => !c.pago_id)

export function desglose(cli: FilaCliente, hoy: string): DesgloseDeuda {
  const v = vigentes(cli)
  const capital = sumMoney(v.map((c) => toMoney(c.total)))
  const pendiente = sumMoney(v.flatMap((c) => c.cuota.map((q) => toMoney(new Decimal(q.interes).plus(q.amortizacion)))))
  const interes = toMoney(Decimal.max(0, new Decimal(pendiente).minus(capital)))
  // Interés moratorio de las cuotas vencidas, con la tasa moratoria copiada en cada compra
  const mora = sumMoney(
    v.map((c) =>
      moraPendiente(
        c.cuota.map((q) => ({ cuota: toMoney(new Decimal(q.interes).plus(q.amortizacion)), fechaVencimiento: q.fecha_vencimiento })),
        { tipoTasa: c.tipo_tasa_moratoria, periodoTasa: c.periodo_tasa_moratoria, capitalizacion: opcional(c.capitalizacion_moratoria), tasa: String(c.tasa_moratoria) },
        hoy,
      ),
    ),
  )
  const vencida = v
    .flatMap((c) => c.cuota.map((q) => q.fecha_vencimiento))
    .filter((f) => f < hoy)
    .sort()[0]
  return {
    clienteId: cli.id,
    moneda: cli.moneda,
    capital,
    interesCompensatorio: interes,
    interesMoratorio: mora,
    diasMora: vencida ? dias360(vencida, hoy) : 0,
    total: sumMoney([capital, interes, mora]),
  }
}

export function clienteDe(cli: FilaCliente, hoy: string): Cliente {
  const d = desglose(cli, hoy)
  const alDia = !gtMoney(d.total, '0')
  const p = cli.persona
  return {
    id: cli.id,
    nombre: nombreDe(p),
    nombres: p.nombres,
    apellidos: p.apellidos,
    fechaNacimiento: p.fecha_nacimiento ?? '',
    documento: cli.dni,
    telefono: opcional(p.celular),
    direccion: opcional(p.direccion),
    condiciones: {
      moneda: cli.moneda,
      tipoTasa: cli.tipo_tasa,
      periodoTasa: cli.periodo_tasa,
      capitalizacion: opcional(cli.capitalizacion),
      tasa: String(cli.tasa),
      tipoTasaMoratoria: cli.tipo_tasa_moratoria,
      periodoTasaMoratoria: cli.periodo_tasa_moratoria,
      capitalizacionMoratoria: opcional(cli.capitalizacion_moratoria),
      tasaMoratoria: String(cli.tasa_moratoria),
      limiteCredito: toMoney(cli.limite_credito),
      maxMeses: cli.max_meses,
      diaCorte: cli.dia_corte,
      diaPago: cli.dia_pago,
    },
    deuda: d.total,
    creditoDisponible: toMoney(Decimal.max(0, new Decimal(cli.limite_credito).minus(d.capital))),
    // Cuota vencida sin pagar: no puede comprar en esta tienda
    estado: d.diasMora > 0 ? 'EN_MORA' : alDia ? 'AL_DIA' : 'CON_DEUDA',
    cumplido: alDia && cli.compra.some((c) => !!c.pago_id),
  }
}

export function estadoCuentaDe(cli: FilaCliente, hoy: string): EstadoCuenta {
  const d = desglose(cli, hoy)
  const { fechaCorte, fechaPago } = cicloDeCompra(hoy, cli.dia_corte, cli.dia_pago)
  return {
    cliente: { id: cli.id, nombre: nombreDe(cli.persona), documento: cli.dni },
    moneda: cli.moneda,
    fechaCorte,
    fechaPago,
    compras: vigentes(cli)
      .map((c) => compraDe(c))
      .sort((a, b) => a.fecha.localeCompare(b.fecha)),
    totalCompras: d.capital,
    intereses: d.interesCompensatorio,
    mora: d.interesMoratorio,
    total: d.total,
  }
}

/** Próxima cuota sin pagar (hoy o después) de las compras vigentes. */
export function proximaCuota(cli: FilaCliente, hoy: string) {
  return vigentes(cli)
    .flatMap((c) => cuotasDe(c, hoy))
    .filter((q) => q.fechaVencimiento >= hoy)
    .sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento))[0]
}

/* ---------- Tiendas, postulaciones y catálogo ---------- */

export function tiendaDe(t: FilaTienda): Tienda {
  return {
    id: t.id,
    nombre: t.nombre,
    rubro: t.rubro,
    ruc: opcional(t.ruc),
    correo: opcional(t.correo),
    ciudad: opcional(t.ciudad),
    distrito: opcional(t.distrito),
    direccion: opcional(t.direccion),
    telefono: opcional(t.telefono),
    estado: t.estado,
    adminUsuario: t.cuenta?.find((c) => c.rol === 'ADMIN_NEGOCIO')?.dni ?? '',
  }
}

export function postulacionDe(p: Postulacion & { ruc: string | null }): Postulacion {
  return {
    id: p.id,
    fecha: p.fecha,
    nombres: p.nombres,
    apellidos: p.apellidos,
    dni: p.dni,
    correo: p.correo,
    celular: p.celular,
    negocio: p.negocio,
    ruc: opcional(p.ruc),
    rubro: p.rubro,
    ciudad: p.ciudad,
    distrito: p.distrito,
    direccion: p.direccion,
  }
}

export function itemDe(i: FilaItem): ItemCatalogo {
  const base = {
    id: i.id,
    imagenUrl: opcional(i.imagen_url),
    nombre: i.nombre,
    descripcion: opcional(i.descripcion),
    proveedor: opcional(i.proveedor),
    precioContado: toMoney(i.precio_contado),
    precioCredito: toMoney(i.precio_credito),
    modalidades: i.item_modalidad.map((m) => m.modalidad),
    estado: i.estado,
  }
  // producto es 1 a 1 con el ítem: PostgREST lo devuelve como objeto (o null en servicios)
  const p = Array.isArray(i.producto) ? i.producto[0] : i.producto
  if (i.tipo === 'PRODUCTO' && p) return { ...base, tipo: 'PRODUCTO', marca: opcional(p.marca), unidadMedida: p.unidad_medida, stock: p.stock }
  return { ...base, tipo: 'SERVICIO' }
}
