import Decimal from 'decimal.js'
import { toMoney } from './credito.ts'
import { admin, ok } from './db.ts'

/**
 * Deuda de un cliente en sus compras vigentes (sin pago):
 * capital = total de las compras; interés = cuotas pendientes − capital; vencida = alguna cuota ya venció.
 * (El interés moratorio está en cliente.mora.)
 */
export async function deudaDe(clienteId: string, hoy: string) {
  const compras = ok(
    await admin.from('compra').select('id, total, cuota(fecha_vencimiento, interes, amortizacion)').eq('cliente_id', clienteId).is('pago_id', null),
  ) as { id: string; total: number; cuota: { fecha_vencimiento: string; interes: number; amortizacion: number }[] }[]
  const cuotas = compras.flatMap((c) => c.cuota)
  const capital = compras.reduce((s, c) => s.plus(c.total), new Decimal(0))
  const pendiente = cuotas.reduce((s, q) => s.plus(q.interes).plus(q.amortizacion), new Decimal(0))
  return {
    compras: compras.map((c) => c.id),
    capital: toMoney(capital),
    interes: toMoney(Decimal.max(0, pendiente.minus(capital))),
    vencida: cuotas.some((q) => q.fecha_vencimiento < hoy),
  }
}
