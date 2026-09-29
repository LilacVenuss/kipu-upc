import { useParams } from 'react-router'
import { PaymentPlanView } from '@/features/shared-views'
import { usePlan } from '@/services/queries'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { Skeleton } from '@/shared/ui/Skeleton'

export function PlanSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-44 rounded-card" />
      <Skeleton className="h-60 rounded-card" />
      <Skeleton className="h-32 rounded-card" />
    </div>
  )
}

export default function PlanPagosPage() {
  const { compraId = '' } = useParams()
  const query = usePlan(compraId)
  const clienteId = query.data?.compra.clienteId

  return (
    <ScreenLayout title="Plan de pagos" back={clienteId ? `/negocio/clientes/${clienteId}` : '/negocio/clientes'}>
      <QueryView query={query} loading={<PlanSkeleton />}>
        {(p) => <PaymentPlanView plan={p.resumen} />}
      </QueryView>
    </ScreenLayout>
  )
}
