import { describe, expect, it } from 'vitest'
import { gtMoney, mulMoney, sumMoney } from './decimal'
import { formatDate, formatMoney, formatRate, tasaSigla } from './format'

describe('format', () => {
  it('formatea dinero con 2 decimales sin floats', () => {
    expect(formatMoney('1234.5', 'PEN')).toMatch(/1,234\.50/)
    expect(formatMoney('0.1', 'USD')).toMatch(/0\.10/)
  })

  it('muestra tasas con mínimo 7 decimales y conserva más', () => {
    expect(formatRate('2.5')).toBe('2.5000000 %')
    expect(formatRate('1.123456789')).toBe('1.123456789 %')
  })

  it('arma siglas de tasa', () => {
    expect(tasaSigla('EFECTIVA', 'ANUAL')).toBe('TEA')
    expect(tasaSigla('NOMINAL', 'MENSUAL')).toBe('TNM')
  })

  it('formatea fechas ISO sin desfase de zona horaria', () => {
    expect(formatDate('2026-01-01')).toMatch(/01/)
    expect(formatDate('2026-01-01')).toMatch(/2026/)
  })
})

describe('decimal', () => {
  it('suma y multiplica sin error de coma flotante', () => {
    expect(sumMoney(['0.10', '0.20'])).toBe('0.30')
    expect(mulMoney('19.99', 3)).toBe('59.97')
  })

  it('compara montos', () => {
    expect(gtMoney('100.01', '100.00')).toBe(true)
    expect(gtMoney('100.00', '100.00')).toBe(false)
  })
})
