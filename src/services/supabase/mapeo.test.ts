import { describe, expect, it } from 'vitest'
import { clienteDe, cuotasDe, desglose, estadoCuentaDe, type FilaCliente, type FilaCompra, planDe } from './mapeo'

const HOY = '2026-10-21'

function compra(id: string, total: number, cuotas: [string, number, number][], pago_id: string | null = null): FilaCompra {
  return {
    id,
    cliente_id: 'c1',
    pago_id,
    fecha: '2026-08-10',
    total,
    moneda: 'PEN',
    modalidad: cuotas.length > 1 ? 'EN_MESES' : 'AL_CORTE',
    plazo: cuotas.length > 1 ? cuotas.length : null,
    fecha_corte: '2026-08-20',
    fecha_pago: '2026-09-01',
    interes_previo: 0.65,
    tipo_tasa: 'NOMINAL',
    periodo_tasa: 'ANUAL',
    tasa: 18,
    tipo_tasa_moratoria: 'EFECTIVA',
    periodo_tasa_moratoria: 'ANUAL',
    capitalizacion_moratoria: null,
    tasa_moratoria: 30,
    compra_item: [{ linea: 1, item_id: null, nombre: 'Arroz', tipo: 'PRODUCTO', cantidad: 2, precio_credito: 24 }],
    cuota: cuotas.map(([fecha, interes, amortizacion], i) => ({ numero: i + 1, fecha_vencimiento: fecha, interes, amortizacion, saldo: 0 })),
  }
}

function cliente(compras: FilaCompra[]): FilaCliente {
  return {
    id: 'c1',
    tienda_id: 't1',
    dni: '45678912',
    moneda: 'PEN',
    tipo_tasa: 'NOMINAL',
    periodo_tasa: 'ANUAL',
    capitalizacion: 'DIARIA',
    tasa: 18,
    tipo_tasa_moratoria: 'EFECTIVA',
    periodo_tasa_moratoria: 'ANUAL',
    capitalizacion_moratoria: null,
    tasa_moratoria: 30,
    limite_credito: 500,
    max_meses: 6,
    dia_corte: 20,
    dia_pago: 1,
    persona: { dni: '45678912', usuario_id: null, nombres: 'Juan', apellidos: 'Pérez', fecha_nacimiento: '1988-03-14', correo: null, celular: '912345678', direccion: null },
    compra: compras,
  }
}

describe('mapeo de Supabase', () => {
  it('deuda: capital e interés de cuotas pendientes; sin cuotas vencidas no hay mora; las compras pagadas no cuentan', () => {
    const cli = cliente([compra('a', 48, [['2026-11-01', 1.2, 24], ['2026-12-01', 0.6, 24]]), compra('b', 30, [['2026-09-01', 0.5, 30]], 'pago1')])
    const d = desglose(cli, HOY)
    expect(d).toMatchObject({ capital: '48.00', interesCompensatorio: '1.80', interesMoratorio: '0.00', total: '49.80', diasMora: 0 })
  })

  it('cuota vencida sin pagar: días de mora 30/360, interés moratorio con la tasa de la compra y estado EN_MORA', () => {
    const cli = cliente([compra('a', 48, [['2026-09-01', 0.7, 48]])])
    // 48.70 × ((1.30)^(50/360) − 1) = 1.81
    expect(desglose(cli, HOY)).toMatchObject({ diasMora: 50, interesMoratorio: '1.81', total: '50.51' })
    expect(clienteDe(cli, HOY).estado).toBe('EN_MORA')
  })

  it('disponible, al día y estrella de cliente cumplido', () => {
    const conDeuda = clienteDe(cliente([compra('a', 120, [['2026-11-01', 2, 120]])]), HOY)
    expect(conDeuda).toMatchObject({ estado: 'CON_DEUDA', creditoDisponible: '380.00', cumplido: false, nombre: 'Juan Pérez', telefono: '912345678' })
    const cumplido = clienteDe(cliente([compra('b', 30, [['2026-09-01', 0.5, 30]], 'pago1')]), HOY)
    expect(cumplido).toMatchObject({ estado: 'AL_DIA', deuda: '0.00', cumplido: true, creditoDisponible: '500.00' })
  })

  it('estados de cuotas: vencida, próxima y pendiente; todas pagadas si la compra tiene pago', () => {
    const c = compra('a', 72, [['2026-10-01', 1, 24], ['2026-11-01', 1, 24], ['2026-12-01', 1, 24]])
    expect(cuotasDe(c, HOY).map((q) => q.estado)).toEqual(['VENCIDA', 'PROXIMA', 'PENDIENTE'])
    expect(cuotasDe({ ...c, pago_id: 'p' }, HOY).every((q) => q.estado === 'PAGADA')).toBe(true)
  })

  it('plan de pagos y estado de cuenta', () => {
    const c = compra('a', 48, [['2026-11-01', 1.2, 24], ['2026-12-01', 0.6, 24]])
    const plan = planDe(c, HOY, 'Bodega')
    expect(plan.compra).toMatchObject({ tienda: 'Bodega', estado: 'VIGENTE', items: [{ subtotal: '48.00', precioCredito: '24.00' }] })
    expect(plan.resumen).toMatchObject({ total: '49.80', interes: '1.80', cuota: '25.20', periodoGracia: 21, plazo: 2 })
    const ec = estadoCuentaDe(cliente([c]), HOY)
    expect(ec).toMatchObject({ fechaCorte: '2026-11-20', fechaPago: '2026-12-01', totalCompras: '48.00', total: '49.80' })
  })
})
