import { ListOrdered } from 'lucide-react'
import { useEffect } from 'react'
import { useParams } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { ModalidadChip } from '@/features/shared-views'
import { ExitoRobot } from './ExitoRobot'
import { useCliente, usePlan } from '@/services/queries'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { SuccessLayout } from '@/shared/layouts/SuccessLayout'
import { formatDate } from '@/shared/lib/format'
import { ButtonLink } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { Skeleton } from '@/shared/ui/Skeleton'

export default function CompraRegistradaPage() {
  const { compraId = '' } = useParams()
  const plan = usePlan(compraId)
  const compra = plan.data?.compra
  const cliente = useCliente(compra?.clienteId)
  const enMeses = compra?.modalidad === 'EN_MESES'
  const reset = useCompraDraft((s) => s.reset)

  useEffect(() => reset(), [reset])

  return (
    <SuccessLayout
      title="¡Compra registrada con éxito!"
      hero={<ExitoRobot />}
      actions={
        <>
          {enMeses && (
            <ButtonLink to={`/negocio/compras/${compraId}/plan`} icon={ListOrdered}>
              Ver plan de pagos
            </ButtonLink>
          )}
          <ButtonLink to="/negocio" replace variant={enMeses ? 'secondary' : 'primary'}>
            Ir a inicio
          </ButtonLink>
        </>
      }
    >
      <QueryView query={plan} loading={<Skeleton className="h-40 rounded-card" />}>
        {({ compra: c }) => (
          <Card className="text-center">
            <p className="font-semibold text-muted">{cliente.data?.nombre ?? ' '}</p>
            <Money value={c.total} moneda={c.moneda} size="xl" className="mt-2 block" />
            <div className="mt-4 flex items-center justify-center gap-2">
              <ModalidadChip compra={c} />
              <span className="text-sm text-muted">{formatDate(c.fecha)}</span>
            </div>
          </Card>
        )}
      </QueryView>
    </SuccessLayout>
  )
}
