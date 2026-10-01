import { CalendarRange } from 'lucide-react'
import { useState } from 'react'
import { PlanSkeleton } from '@/features/business/PlanPagosPage'
import { PaymentPlanView } from '@/features/shared-views'
import { useMisPlanes } from '@/services/queries'
import { EmptyState, QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { formatDate } from '@/shared/lib/format'
import { Field, SelectInput } from '@/shared/ui/inputs'

export default function MiPlanPage() {
  const query = useMisPlanes()
  const [sel, setSel] = useState<string | null>(null)

  return (
    <ScreenLayout title="Plan de pagos" large>
      <QueryView query={query} loading={<PlanSkeleton />}>
        {(planes) => {
          if (planes.length === 0) return <EmptyState icon={CalendarRange} title="Sin compras en meses" />
          const plan = planes.find((p) => p.compra.id === sel) ?? planes[0]!
          return (
            <>
              {planes.length > 1 && (
                <Field label="Compra" className="mb-4">
                  {(a) => (
                    <SelectInput {...a} value={plan.compra.id} onChange={(e) => setSel(e.target.value)}>
                      {planes.map((p) => (
                        <option key={p.compra.id} value={p.compra.id}>
                          {p.compra.tienda} · {formatDate(p.compra.fecha)} · {p.compra.plazo} meses
                        </option>
                      ))}
                    </SelectInput>
                  )}
                </Field>
              )}
              <PaymentPlanView plan={plan.resumen} />
            </>
          )
        }}
      </QueryView>
    </ScreenLayout>
  )
}
