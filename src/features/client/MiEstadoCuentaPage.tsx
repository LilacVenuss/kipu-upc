import { FileText } from 'lucide-react'
import { StatementSkeleton } from '@/features/business/cobranza/EstadoCuentaPage'
import { StatementView } from '@/features/shared-views'
import { useMiEstadoCuenta } from '@/services/queries'
import { EmptyState, QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { SectionTitle } from '@/shared/ui/Card'

/** Un estado de cuenta por cada tienda que registró al cliente. */
export default function MiEstadoCuentaPage() {
  const query = useMiEstadoCuenta()
  return (
    <ScreenLayout title="Estado de cuenta" large>
      <QueryView query={query} loading={<StatementSkeleton />}>
        {(estados) =>
          estados.length === 0 ? (
            <EmptyState icon={FileText} title="Sin estados de cuenta" />
          ) : (
            estados.map((e) => (
              <section key={e.cliente.id} aria-label={e.tienda}>
                {estados.length > 1 && <SectionTitle>{e.tienda}</SectionTitle>}
                <StatementView estado={e} />
              </section>
            ))
          )
        }
      </QueryView>
    </ScreenLayout>
  )
}
