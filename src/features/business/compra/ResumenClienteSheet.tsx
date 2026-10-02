import type { Cliente } from '@/models'
import { DataList, DataRow } from '@/shared/components/finance'
import { Money, Rate } from '@/shared/components/Money'
import { StatusChip } from '@/shared/components/StatusChip'
import { Button } from '@/shared/ui/Button'
import { Sheet } from '@/shared/ui/Sheet'

const PERIODO = { ANUAL: 'Anual', MENSUAL: 'Mensual' } as const
const CAPITALIZACION = { DIARIA: 'Diaria', MENSUAL: 'Mensual' } as const

/**
 * Vista rápida, solo lectura, de las condiciones que se aplican a la compra.
 * Se editan en Clientes → Editar, nunca dentro del flujo de compra.
 */
export function ResumenClienteSheet({ cliente: c, onClose }: { cliente: Cliente | null; onClose: () => void }) {
  const k = c?.condiciones
  return (
    <Sheet open={!!c} onClose={onClose} title={c?.nombre ?? ''}>
      {c && k && (
        <>
          <div className="max-h-[60dvh] overflow-y-auto">
            <DataList>
              <DataRow label="DNI">
                <span className="num">{c.documento}</span>
              </DataRow>
              <DataRow label="Estado">
                <StatusChip estado={c.estado} />
              </DataRow>
              <DataRow label="Disponible" strong>
                <Money value={c.creditoDisponible} moneda={k.moneda} className="font-bold" />
              </DataRow>
              <DataRow label="Límite de crédito">
                <Money value={k.limiteCredito} moneda={k.moneda} />
              </DataRow>
              <DataRow label="Tipo de tasa">{k.tipoTasa === 'EFECTIVA' ? 'Efectiva' : 'Nominal'}</DataRow>
              <DataRow label="Período">{PERIODO[k.periodoTasa]}</DataRow>
              {k.tipoTasa === 'NOMINAL' && k.capitalizacion && <DataRow label="Capitalización">{CAPITALIZACION[k.capitalizacion]}</DataRow>}
              <DataRow label="Tasa de interés">
                <Rate value={k.tasa} tipo={k.tipoTasa} periodo={k.periodoTasa} />
              </DataRow>
              <DataRow label="Tasa moratoria">
                <Rate value={k.tasaMoratoria} tipo={k.tipoTasaMoratoria} periodo={k.periodoTasaMoratoria} />
              </DataRow>
              <DataRow label="Máx. meses">
                <span className="num">{k.maxMeses}</span>
              </DataRow>
              <DataRow label="Fecha de corte">Día {k.diaCorte}</DataRow>
              <DataRow label="Fecha de pago">Día {k.diaPago}</DataRow>
              <DataRow label="Moneda">{k.moneda === 'PEN' ? 'Soles' : 'Dólares'}</DataRow>
            </DataList>
          </div>
          <Button variant="secondary" className="mt-4" onClick={onClose}>
            Cerrar
          </Button>
        </>
      )}
    </Sheet>
  )
}
