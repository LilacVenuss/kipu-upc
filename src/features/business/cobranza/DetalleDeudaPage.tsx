import { FileText, Wallet } from 'lucide-react'
import { useParams } from 'react-router'
import { DebtBreakdown } from '@/features/shared-views'
import { useCliente, useDeuda } from '@/services/queries'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { gtMoney } from '@/shared/lib/decimal'
import { ButtonLink } from '@/shared/ui/Button'
import { Skeleton } from '@/shared/ui/Skeleton'

export default function DetalleDeudaPage() {
  const { clienteId = '' } = useParams()
  const deuda = useDeuda(clienteId)
  const cliente = useCliente(clienteId)
  const tieneDeuda = deuda.data ? gtMoney(deuda.data.total, '0') : false

  return (
    <ScreenLayout title={cliente.data?.nombre ?? 'Deuda'} back="/negocio/cobros">
      <QueryView
        query={deuda}
        loading={
          <div className="space-y-3">
            <Skeleton className="h-36 rounded-card" />
            <Skeleton className="h-56 rounded-card" />
          </div>
        }
      >
        {(d) => (
          <>
            <DebtBreakdown deuda={d} />
            <div className="mt-6 space-y-2">
              {tieneDeuda && (
                <ButtonLink to={`/negocio/cobros/${clienteId}/pago`} icon={Wallet}>
                  Registrar pago
                </ButtonLink>
              )}
              <ButtonLink to={`/negocio/cobros/${clienteId}/estado-cuenta`} icon={FileText} variant="secondary">
                Estado de cuenta
              </ButtonLink>
            </div>
          </>
        )}
      </QueryView>
    </ScreenLayout>
  )
}
