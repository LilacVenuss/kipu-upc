import { Wallet } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { INFO } from '@/features/shared-views'
import type { ConceptoPago } from '@/models'
import { useCliente, usePreviewPago, useRegistrarPago } from '@/services/queries'
import { BreakdownList } from '@/shared/components/finance'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { gtMoney } from '@/shared/lib/decimal'
import { applyApiError } from '@/shared/lib/forms'
import { moneyLabel } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { Card, SectionTitle } from '@/shared/ui/Card'
import { ReadOnlyField } from '@/shared/ui/inputs'
import { ConfirmSheet } from '@/shared/ui/Sheet'
import { Skeleton } from '@/shared/ui/Skeleton'

export const CONCEPTO: Record<ConceptoPago, { label: string; info: string }> = {
  MORA: { label: 'Mora', info: INFO.mora },
  INTERES: { label: 'Interés compensatorio', info: INFO.interes },
  CAPITAL: { label: 'Capital', info: INFO.capital },
}

export default function RegistrarPagoPage() {
  const { clienteId = '' } = useParams()
  const preview = usePreviewPago(clienteId)
  const cliente = useCliente(clienteId)
  const registrar = useRegistrarPago()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const p = preview.data

  return (
    <ScreenLayout
      title="Registrar pago"
      back={`/negocio/cobros/${clienteId}`}
      footer={
        <Button icon={Wallet} disabled={!p || !gtMoney(p.total, '0')} onClick={() => setConfirm(true)}>
          Registrar pago
        </Button>
      }
    >
      <QueryView
        query={preview}
        loading={
          <div className="space-y-3">
            <Skeleton className="h-28 rounded-card" />
            <Skeleton className="h-56 rounded-card" />
          </div>
        }
      >
        {(pv) => (
          <>
            <p className="mb-3 px-1 font-semibold text-muted">{cliente.data?.nombre}</p>
            <ReadOnlyField label="Monto a pagar" value={<Money value={pv.total} moneda={pv.moneda} size="xl" className="text-kipu-dark" />} ariaValue={moneyLabel(pv.total, pv.moneda)} />

            <SectionTitle>Orden de aplicación</SectionTitle>
            <Card>
              <BreakdownList
                ordered
                moneda={pv.moneda}
                total={pv.total}
                lines={pv.orden.map((l) => ({ label: CONCEPTO[l.concepto].label, info: CONCEPTO[l.concepto].info, value: l.monto }))}
              />
            </Card>
            <p className="mt-4 px-1 text-sm text-muted">Pago total. No se aceptan pagos parciales.</p>
          </>
        )}
      </QueryView>

      {p && (
        <ConfirmSheet
          open={confirm}
          onClose={() => setConfirm(false)}
          title="¿Registrar pago?"
          confirmLabel="Confirmar pago"
          loading={registrar.isPending}
          onConfirm={async () => {
            try {
              const pago = await registrar.mutateAsync(clienteId)
              setConfirm(false)
              navigate(`/negocio/pagos/${pago.id}/registrado`, { replace: true })
            } catch (e) {
              applyApiError(e)
            }
          }}
        >
          <div className="rounded-2xl bg-surface-soft p-4 text-center">
            <div className="text-sm font-semibold text-muted">{cliente.data?.nombre}</div>
            <Money value={p.total} moneda={p.moneda} size="lg" />
          </div>
        </ConfirmSheet>
      )}
    </ScreenLayout>
  )
}
