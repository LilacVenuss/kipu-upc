import Decimal from 'decimal.js'
import { moraPendiente, toMoney } from './credito.ts'
import { admin, ok } from './db.ts'

type FilaCuota = { fecha_vencimiento: string; interes: number; amortizacion: number }
type FilaCompra = {
  id: string
  total: number
  tipo_tasa_moratoria: 'NOMINAL' | 'EFECTIVA'
  periodo_tasa_moratoria: 'ANUAL' | 'MENSUAL'
  capitalizacion_moratoria: 'DIARIA' | 'MENSUAL' | null
  tasa_moratoria: number
  cuota: FilaCuota[]
}

/**
 * Deuda de un cliente en sus compras vigentes (sin pago):
 * capital = total de las compras; interés = cuotas pendientes − capital;
 * mora = interés moratorio de las cuotas vencidas (tasa moratoria copiada en cada compra); vencida = alguna cuota ya venció.
 */
export async function deudaDe(clienteId: string, hoy: string) {
  const compras = ok(
    await admin
      .from('compra')
      .select('id, total, tipo_tasa_moratoria, periodo_tasa_moratoria, capitalizacion_moratoria, tasa_moratoria, cuota(fecha_vencimiento, interes, amortizacion)')
      .eq('cliente_id', clienteId)
      .is('pago_id', null),
  ) as FilaCompra[]
  const cuotas = compras.flatMap((c) => c.cuota)
  const capital = compras.reduce((s, c) => s.plus(c.total), new Decimal(0))
  const pendiente = cuotas.reduce((s, q) => s.plus(q.interes).plus(q.amortizacion), new Decimal(0))
  const mora = compras.reduce(
    (s, c) =>
      s.plus(
        moraPendiente(
          c.cuota.map((q) => ({ cuota: toMoney(new Decimal(q.interes).plus(q.amortizacion)), fechaVencimiento: q.fecha_vencimiento })),
          { tipoTasa: c.tipo_tasa_moratoria, periodoTasa: c.periodo_tasa_moratoria, capitalizacion: c.capitalizacion_moratoria ?? undefined, tasa: String(c.tasa_moratoria) },
          hoy,
        ),
      ),
    new Decimal(0),
  )
  return {
    compras: compras.map((c) => c.id),
    capital: toMoney(capital),
    interes: toMoney(Decimal.max(0, pendiente.minus(capital))),
    mora: toMoney(mora),
    vencida: cuotas.some((q) => q.fecha_vencimiento < hoy),
  }
}
