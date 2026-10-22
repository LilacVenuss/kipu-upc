import { describe, expect, it } from 'vitest'
import * as front from '../../../src/shared/lib/credito'
import * as servidor from './credito.ts'

// Las Edge Functions usan una copia del cálculo: ambas deben dar exactamente lo mismo
describe('credito: copia del servidor = front', () => {
  const casos = [
    { k: { tipoTasa: 'NOMINAL', periodoTasa: 'ANUAL', capitalizacion: 'DIARIA', tasa: '18', diaCorte: 20, diaPago: 1 }, capital: '43.20', fecha: '2026-10-25', plazo: null },
    { k: { tipoTasa: 'NOMINAL', periodoTasa: 'ANUAL', capitalizacion: 'MENSUAL', tasa: '24.5', diaCorte: 5, diaPago: 15 }, capital: '239.60', fecha: '2026-01-31', plazo: 3 },
    { k: { tipoTasa: 'EFECTIVA', periodoTasa: 'MENSUAL', tasa: '2.1234567', diaCorte: 28, diaPago: 10 }, capital: '1000.00', fecha: '2026-12-29', plazo: 12 },
    { k: { tipoTasa: 'EFECTIVA', periodoTasa: 'ANUAL', tasa: '35', diaCorte: 15, diaPago: 25 }, capital: '80.40', fecha: '2026-03-10', plazo: null },
  ] as const

  for (const c of casos) {
    it(`${c.k.tipoTasa} ${c.k.periodoTasa} ${c.plazo ?? 'al corte'}`, () => {
      expect(servidor.calcularCredito(c.capital, c.k, c.fecha, c.plazo)).toEqual(front.calcularCredito(c.capital, c.k, c.fecha, c.plazo))
    })
  }

  it('ejemplo del enunciado: 43.20 a 18 % TNA por 30 días → 43.85', () => {
    const r = servidor.calcularCredito('43.20', casos[0].k, '2026-11-01', null)
    expect(r.fechaPago).toBe('2026-12-01')
    expect(r.total).toBe('43.85')
  })
})
