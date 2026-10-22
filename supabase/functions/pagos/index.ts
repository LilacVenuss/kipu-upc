// Admin Negocio: registrar el pago total de un cliente (no hay pagos parciales).
// Se aplica en orden Mora → Interés compensatorio → Capital y cancela todas sus compras vigentes.
import Decimal from 'decimal.js'
import { toMoney } from '../_shared/credito.ts'
import { admin, exigirTienda, ok } from '../_shared/db.ts'
import { deudaDe } from '../_shared/deuda.ts'
import { ApiError, hoyLima, id, noEncontrado, servir } from '../_shared/http.ts'

servir(async (b, req) => {
  const { tiendaId } = await exigirTienda(req)
  if (b.accion !== 'registrar') throw new ApiError('ACCION', 'Acción no válida')
  const clienteId = id(b.clienteId)
  const cli = ok(await admin.from('cliente').select('moneda, mora, persona(nombres, apellidos)').eq('id', clienteId).eq('tienda_id', tiendaId).maybeSingle()) as unknown as {
    moneda: string
    mora: number
    persona: { nombres: string; apellidos: string }
  } | null
  if (!cli) throw noEncontrado()

  const hoy = hoyLima()
  const d = await deudaDe(clienteId, hoy)
  const aplicado = [
    { concepto: 'MORA', monto: toMoney(cli.mora) },
    { concepto: 'INTERES', monto: d.interes },
    { concepto: 'CAPITAL', monto: d.capital },
  ]
  const total = toMoney(aplicado.reduce((s, l) => s.plus(l.monto), new Decimal(0)))
  if (!new Decimal(total).gt(0)) throw new ApiError('SIN_DEUDA', 'El cliente no tiene deuda')

  const { data: pagoId, error } = await admin.rpc('registrar_pago', {
    p: { cliente_id: clienteId, fecha: hoy, moneda: cli.moneda, total, detalle: aplicado, compras: d.compras },
  })
  if (error) {
    if (error.message.startsWith('DEUDA_CAMBIO')) throw new ApiError('DEUDA_CAMBIO', 'La deuda cambió mientras tanto. Revisa el monto e inténtalo de nuevo.')
    throw error
  }
  return { id: pagoId, clienteId, clienteNombre: `${cli.persona.nombres} ${cli.persona.apellidos}`, fecha: hoy, moneda: cli.moneda, aplicado, total }
})
