import { StatementSkeleton } from '@/features/business/cobranza/EstadoCuentaPage'
import { StatementView } from '@/features/shared-views'
import { useMiEstadoCuenta } from '@/services/queries'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'

export default function MiEstadoCuentaPage() {
  const query = useMiEstadoCuenta()
  return (
    <ScreenLayout title="Estado de cuenta" large>
      <QueryView query={query} loading={<StatementSkeleton />}>
        {(e) => <StatementView estado={e} />}
      </QueryView>
    </ScreenLayout>
  )
}
