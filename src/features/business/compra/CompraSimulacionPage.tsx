import { useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { draftTotal, useCompraDraft } from '@/app/stores/compraDraft'
import { PaymentPlanView } from '@/features/shared-views'
import type { CompraDraft } from '@/models'
import { useRegistrarCompra, useSimular } from '@/services/queries'
import { Money } from '@/shared/components/Money'
import { ErrorState } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { Decimal, toMoney } from '@/shared/lib/decimal'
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
      ? { clienteId: draft.cliente.id, clienteNuevo: draft.clienteNuevo ?? undefined, fecha: draft.fecha, items: draft.items, modalidad: draft.modalidad, plazoMeses: draft.plazoMeses ?? undefined }
      : null

  const { simulacion, setSimulacion } = draft
  const run = () => {
    if (payload) simular.mutate(payload, { onSuccess: setSimulacion })
  }

  useEffect(() => {
    if (!simulacion) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!payload || !draft.cliente) return <Navigate to="/negocio/compra/cliente" replace />
  const moneda = draft.cliente.condiciones.moneda
  const total = draftTotal(draft.items)
  const queda = toMoney(new Decimal(draft.cliente.creditoDisponible).minus(total))

  return (
    <ScreenLayout
      title="Simulación"
      back="/negocio/compra/modalidad"
      actions={<CancelarCompra />}
      header={
        <div className="space-y-3">
          <CompraStepper paso={3} />
          {/* Contexto siempre visible: quién compra, cuánto y cuánto crédito le queda */}
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-2.5 text-sm shadow-card">
            <span className="min-w-0 truncate font-semibold text-text">{draft.cliente?.nombre}</span>
            <span className="shrink-0 text-right leading-snug whitespace-nowrap text-muted">
              <span className="block">
                Compra <Money value={total} moneda={moneda} className="text-sm font-semibold text-text" />
              </span>
              <span className="block">
                Disponible después <Money value={queda} moneda={moneda} className="text-sm font-semibold text-kipu-dark" />
              </span>
            </span>
          </div>
        </div>
      }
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
