import { ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { useCuentasPorCobrar } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { ListItem } from '@/shared/components/ListItem'
import { Money } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { Decimal } from '@/shared/lib/decimal'
import { SegmentedControl } from '@/shared/ui/inputs'

type Orden = 'MONTO' | 'MORA'

export default function CuentasPorCobrarPage() {
  const query = useCuentasPorCobrar()
  const [orden, setOrden] = useState<Orden>('MORA')

  return (
    <ScreenLayout
      title="Cuentas por cobrar"
      back="/negocio"
      header={
        <SegmentedControl
          label="Ordenar por"
          value={orden}
          onChange={setOrden}
          options={[
            { value: 'MORA', label: 'Mora' },
            { value: 'MONTO', label: 'Monto' },
          ]}
        />
      }
    >
      <QueryView query={query}>
        {(cuentas) => {
          if (cuentas.length === 0) return <EmptyState icon={ReceiptText} title="Sin deudas pendientes" />
          const sorted = [...cuentas].sort((a, b) =>
            orden === 'MORA' ? b.diasMora - a.diasMora || new Decimal(b.total).comparedTo(a.total) : new Decimal(b.total).comparedTo(a.total),
          )
          return (
            <ul className="space-y-3">
              {sorted.map((c, i) => (
                <ListItem
                  key={c.cliente.id}
                  index={i}
                  to={`/negocio/cobros/${c.cliente.id}`}
                  leading={<Avatar name={c.cliente.nombre} />}
                  title={c.cliente.nombre}
                  subtitle={c.diasMora > 0 ? `${c.diasMora} días de mora` : <span className="num">{c.cliente.documento}</span>}
                  trailing={
                    <>
                      <Money value={c.total} moneda={c.moneda} />
                      <StatusChip estado={c.cliente.estado} />
                    </>
                  }
                />
              ))}
            </ul>
          )
        }}
      </QueryView>
    </ScreenLayout>
  )
}
