import { useParams } from 'react-router'
import { usePago } from '@/services/queries'
import { BreakdownList } from '@/shared/components/finance'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { SuccessLayout } from '@/shared/layouts/SuccessLayout'
import { formatDate } from '@/shared/lib/format'
import { ButtonLink } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { Skeleton } from '@/shared/ui/Skeleton'
import { CONCEPTO } from './RegistrarPagoPage'

export default function PagoRegistradoPage() {
  const { pagoId = '' } = useParams()
  const query = usePago(pagoId)

  return (
    <SuccessLayout
      title="Pago registrado"
      actions={
        <ButtonLink to="/negocio/cobros" replace>
          Cuentas por cobrar
        </ButtonLink>
      }
    >
      <QueryView query={query} loading={<Skeleton className="h-64 rounded-card" />}>
        {(p) => (
          <>
            <Card className="text-center">
              <p className="font-semibold text-muted">{p.clienteNombre}</p>
              <Money value={p.total} moneda={p.moneda} size="xl" className="mt-2 block" />
              <p className="mt-3 text-sm text-muted">{formatDate(p.fecha)}</p>
            </Card>
            <Card className="mt-3">
              <BreakdownList ordered moneda={p.moneda} total={p.total} totalLabel="Total aplicado" lines={p.aplicado.map((l) => ({ label: CONCEPTO[l.concepto].label, value: l.monto }))} />
            </Card>
          </>
        )}
      </QueryView>
    </SuccessLayout>
  )
}
