/**
 * Reglas financieras de una compra al crédito (enunciado SI642):
 * año de 360 días y mes comercial de 30 días, interés por los días entre la compra y la fecha de pago,
 * método francés vencido simple ordinario para pagos en meses (con el período previo capitalizado).
 * Las usa el mock como si fuera el backend; las fechas del ciclo también se muestran en la UI.
 */
import type { CondicionesFinancieras, Cuota, ISODate, Money } from '@/models'
import { Decimal, toMoney } from './decimal'

function parse(iso: ISODate) {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m, d }
}
function iso(y: number, m: number, d: number): ISODate {
  // Normaliza desbordes de mes (m = 13 → enero del año siguiente)
  const date = new Date(y, m - 1, d)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function addMonths(fecha: ISODate, n: number): ISODate {
  const { y, m, d } = parse(fecha)
  return iso(y, m + n, d)
}

/** Días comerciales (30/360) entre dos fechas: cada mes cuenta 30 días. */
export function dias360(desde: ISODate, hasta: ISODate): number {
  const a = parse(desde)
  const b = parse(hasta)
  return (b.y - a.y) * 360 + (b.m - a.m) * 30 + (Math.min(b.d, 30) - Math.min(a.d, 30))
}

/**
 * Corte y pago que le tocan a una compra. Si se compra después del día de corte, pasa al ciclo siguiente.
 * La fecha de pago es el primer día de pago posterior al corte.
 */
export function cicloDeCompra(fechaCompra: ISODate, diaCorte: number, diaPago: number) {
  const { y, m, d } = parse(fechaCompra)
  const fechaCorte = iso(y, d <= diaCorte ? m : m + 1, diaCorte)
  const c = parse(fechaCorte)
  const fechaPago = iso(c.y, diaPago > diaCorte ? c.m : c.m + 1, diaPago)
  return { fechaCorte, fechaPago }
}

/** Tasa efectiva para `dias` días a partir de la tasa pactada (en %), convirtiendo nominal → efectiva si hace falta. */
export function tasaEfectiva(k: Pick<CondicionesFinancieras, 'tipoTasa' | 'periodoTasa' | 'capitalizacion' | 'tasa'>, dias: number): Decimal {
  const tasa = new Decimal(k.tasa).dividedBy(100)
  const periodo = k.periodoTasa === 'ANUAL' ? 360 : 30
  if (k.tipoTasa === 'EFECTIVA') return tasa.plus(1).pow(new Decimal(dias).dividedBy(periodo)).minus(1)
  const cap = k.capitalizacion === 'DIARIA' ? 1 : 30
  return tasa.times(cap).dividedBy(periodo).plus(1).pow(new Decimal(dias).dividedBy(cap)).minus(1)
}

/**
 * Interés moratorio pendiente: por cada cuota vencida y sin pagar,
 * monto de la cuota × tasa moratoria efectiva por los días de atraso (30/360).
 * La tasa moratoria es la copiada en la compra (puede ser nominal o efectiva, con su período y capitalización).
 */
export function moraPendiente(
  cuotas: { cuota: Money; fechaVencimiento: ISODate }[],
  k: Pick<CondicionesFinancieras, 'tipoTasa' | 'periodoTasa' | 'capitalizacion' | 'tasa'>,
  hoy: ISODate,
): Money {
  return toMoney(
    cuotas
      .filter((q) => q.fechaVencimiento < hoy)
      .reduce((s, q) => s.plus(toMoney(new Decimal(q.cuota).times(tasaEfectiva(k, dias360(q.fechaVencimiento, hoy))))), new Decimal(0)),
  )
}

export interface CalculoCredito {
  fechaCorte: ISODate
  fechaPago: ISODate
  /** Días comerciales entre la compra y la fecha de pago */
  diasPrevios: number
  /** Interés de esos días. En meses se capitaliza antes de calcular las cuotas. */
  interesPrevio: Money
  interes: Money
  total: Money
  cronograma: Omit<Cuota, 'estado'>[]
}

export function calcularCredito(
  capital: Money,
  k: Pick<CondicionesFinancieras, 'tipoTasa' | 'periodoTasa' | 'capitalizacion' | 'tasa' | 'diaCorte' | 'diaPago'>,
  fechaCompra: ISODate,
  plazoMeses: number | null,
): CalculoCredito {
  const { fechaCorte, fechaPago } = cicloDeCompra(fechaCompra, k.diaCorte, k.diaPago)
  const diasPrevios = Math.max(0, dias360(fechaCompra, fechaPago))
  const C = new Decimal(capital)
  const interesPrevio = new Decimal(toMoney(C.times(tasaEfectiva(k, diasPrevios))))

  let cronograma: CalculoCredito['cronograma']
  if (!plazoMeses) {
    // Pago al corte: un solo pago en la fecha de pago con el interés de los días transcurridos
    cronograma = [{ numero: 1, fechaVencimiento: fechaPago, cuota: toMoney(C.plus(interesPrevio)), interes: toMoney(interesPrevio), amortizacion: toMoney(C), saldo: '0.00' }]
  } else {
    // Método francés vencido: cuota fija sobre el capital con el período previo capitalizado
    const i = tasaEfectiva(k, 30)
    const n = plazoMeses
    let saldo = C.plus(interesPrevio)
    const cuota = new Decimal(toMoney(i.isZero() ? saldo.dividedBy(n) : saldo.times(i).dividedBy(new Decimal(1).minus(i.plus(1).pow(-n)))))
    cronograma = Array.from({ length: n }, (_, idx) => {
      const interes = new Decimal(toMoney(saldo.times(i)))
      // La última cuota absorbe el redondeo
      const amortizacion = idx === n - 1 ? saldo : cuota.minus(interes)
      saldo = saldo.minus(amortizacion)
      return {
        numero: idx + 1,
        fechaVencimiento: addMonths(fechaPago, idx + 1),
        cuota: toMoney(amortizacion.plus(interes)),
        interes: toMoney(interes),
        amortizacion: toMoney(amortizacion),
        saldo: toMoney(saldo),
      }
    })
  }

  const total = cronograma.reduce((acc, q) => acc.plus(q.cuota), new Decimal(0))
  return {
    fechaCorte,
    fechaPago,
    diasPrevios,
    interesPrevio: toMoney(interesPrevio),
    interes: toMoney(total.minus(C)),
    total: toMoney(total),
    cronograma,
  }
}
