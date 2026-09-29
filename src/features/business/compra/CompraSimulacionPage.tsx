import { useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { PaymentPlanView } from '@/features/shared-views'
import type { CompraDraft } from '@/models'
import { useRegistrarCompra, useSimular } from '@/services/queries'
import { ErrorState } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { applyApiError } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
import { Skeleton } from '@/shared/ui/Skeleton'
import { CancelarCompra, CompraStepper } from './shared'

export default function CompraSimulacionPage() {
  const draft = useCompraDraft()
  const navigate = useNavigate()
  const simular = useSimular()
  const registrar = useRegistrarCompra()

  const payload: CompraDraft | null =
    draft.cliente && draft.modalidad && draft.items.length > 0
      ? { clienteId: draft.cliente.id, fecha: draft.fecha, items: draft.items, modalidad: draft.modalidad, plazoMeses: draft.plazoMeses ?? undefined }
      : null

  const { simulacion, setSimulacion } = draft
  const run = () => {
    if (payload) simular.mutate(payload, { onSuccess: setSimulacion })
  }

  useEffect(() => {
    if (!simulacion) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!payload) return <Navigate to="/negocio/compra/cliente" replace />

  return (
    <ScreenLayout
      title="Simulación"
      back="/negocio/compra/modalidad"
      actions={<CancelarCompra />}
      header={<CompraStepper paso={3} />}
      footer={
        <Button
          disabled={!simulacion}
          loading={registrar.isPending}
          onClick={async () => {
            try {
              const compra = await registrar.mutateAsync(payload)
              // El borrador se limpia al montar la confirmación (evita volver al paso 1 antes de navegar)
              navigate(`/negocio/compra/registrada/${compra.id}`, { replace: true })
            } catch (e) {
              applyApiError(e)
            }
          }}
        >
          Registrar compra
        </Button>
      }
    >
      {simulacion ? (
        <PaymentPlanView plan={simulacion} />
      ) : simular.isError ? (
        <ErrorState message={simular.error.message} onRetry={run} />
      ) : (
        <div className="space-y-3" role="status" aria-label="Simulando">
          <Skeleton className="h-44 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      )}
    </ScreenLayout>
  )
}
