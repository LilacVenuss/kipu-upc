import { describe, expect, it } from 'vitest'
import { calcularCredito, cicloDeCompra, dias360, tasaEfectiva } from './credito'

const tna18 = { tipoTasa: 'NOMINAL', periodoTasa: 'ANUAL', capitalizacion: 'DIARIA', tasa: '18.0000000', diaCorte: 20, diaPago: 1 } as const

describe('crédito', () => {
  it('días comerciales 30/360', () => {
    expect(dias360('2026-10-01', '2026-11-01')).toBe(30)
    expect(dias360('2026-10-15', '2026-10-26')).toBe(11) // ejemplo del enunciado
  })

  it('compra después del corte pasa al ciclo siguiente', () => {
    expect(cicloDeCompra('2026-10-01', 20, 1)).toEqual({ fechaCorte: '2026-10-20', fechaPago: '2026-11-01' })
    expect(cicloDeCompra('2026-10-20', 20, 1).fechaCorte).toBe('2026-10-20')
    expect(cicloDeCompra('2026-10-21', 20, 1)).toEqual({ fechaCorte: '2026-11-20', fechaPago: '2026-12-01' })
    expect(cicloDeCompra('2026-10-25', 20, 1)).toEqual({ fechaCorte: '2026-11-20', fechaPago: '2026-12-01' })
    // En meses, la 1.ª cuota cae un mes después de ese pago
    expect(calcularCredito('100.00', tna18, '2026-10-25', 3).cronograma[0].fechaVencimiento).toBe('2027-01-01')
    expect(cicloDeCompra('2026-12-05', 25, 5)).toEqual({ fechaCorte: '2026-12-25', fechaPago: '2027-01-05' })
  })

  it('pago al corte cobra interés de compra a fecha de pago', () => {
    const r = calcularCredito('43.20', tna18, '2026-10-01', null)
    expect(r).toMatchObject({ fechaPago: '2026-11-01', diasPrevios: 30, interes: '0.65', total: '43.85' })
    expect(r.cronograma).toHaveLength(1)
  })

  it('efectiva mensual de 1.5 % en 30 días es 1.5 %', () => {
    expect(tasaEfectiva({ tipoTasa: 'EFECTIVA', periodoTasa: 'MENSUAL', tasa: '1.5000000' }, 30).toFixed(7)).toBe('0.0150000')
  })

  it('método francés: cuotas iguales, capitaliza el período previo y salda la deuda', () => {
    const r = calcularCredito('300.00', tna18, '2026-10-01', 3)
    expect(r.interesPrevio).toBe('4.53')
    expect(r.cronograma.map((q) => q.fechaVencimiento)).toEqual(['2026-12-01', '2027-01-01', '2027-02-01'])
    expect(new Set(r.cronograma.slice(0, 2).map((q) => q.cuota)).size).toBe(1)
    expect(r.cronograma.at(-1)!.saldo).toBe('0.00')
    const amort = r.cronograma.reduce((a, q) => a + Number(q.amortizacion), 0)
    expect(amort.toFixed(2)).toBe('304.53')
  })
})
