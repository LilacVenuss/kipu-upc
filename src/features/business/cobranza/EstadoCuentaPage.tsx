import { useParams } from 'react-router'
import { StatementView } from '@/features/shared-views'
import { useEstadoCuenta } from '@/services/queries'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { Skeleton } from '@/shared/ui/Skeleton'

export function StatementSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-40 rounded-card" />
      <Skeleton className="h-48 rounded-card" />
      <Skeleton className="h-48 rounded-card" />
    </div>
  )
}

export default function EstadoCuentaPage() {
  const { clienteId = '' } = useParams()
  const query = useEstadoCuenta(clienteId)

  return (
    <ScreenLayout title="Estado de cuenta" back={`/negocio/cobros/${clienteId}`}>
      <QueryView query={query} loading={<StatementSkeleton />}>
        {(e) => <StatementView estado={e} />}
      </QueryView>
    </ScreenLayout>
  )
}
