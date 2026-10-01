import { ChevronRight, FileText, Pencil, ReceiptText, ShoppingBag } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { PurchaseList } from '@/features/shared-views'
import { useCliente, useComprasCliente } from '@/services/queries'
import { CreditMeter, DataList, DataRow } from '@/shared/components/finance'
import { Avatar } from '@/shared/components/KipuLogo'
import { Rate } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { formatDate } from '@/shared/lib/format'
import { Button, IconButton } from '@/shared/ui/Button'
import { Card, SectionTitle } from '@/shared/ui/Card'
import { Skeleton, SkeletonList } from '@/shared/ui/Skeleton'

function LinkRow({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link to={to} className="pressable flex h-14 items-center gap-3 rounded-2xl bg-surface px-4 font-semibold shadow-card">
      <span className="text-kipu-dark">{icon}</span>
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-5 text-muted/60" aria-hidden />
    </Link>
  )
}

export default function DetalleClientePage() {
  const { clienteId = '' } = useParams()
  const query = useCliente(clienteId)
  const compras = useComprasCliente(clienteId)
  const setCliente = useCompraDraft((s) => s.setCliente)
  const navigate = useNavigate()

  return (
    <ScreenLayout
      title="Cliente"
      back="/negocio/clientes"
      actions={<IconButton icon={Pencil} label="Editar cliente" onClick={() => navigate(`/negocio/clientes/${clienteId}/editar`)} />}
    >
      <QueryView
        query={query}
        loading={
          <div className="space-y-3">
            <Skeleton className="h-52 rounded-card" />
            <Skeleton className="h-40 rounded-card" />
          </div>
        }
      >
        {(c) => {
          const k = c.condiciones
          return (
            <>
              <Card>
                <div className="flex items-center gap-3.5">
                  <Avatar name={c.nombre} className="size-13 text-base" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{c.nombre}</p>
                    <p className="num text-sm text-muted">{c.documento}</p>
                    {c.fechaNacimiento && <p className="text-sm text-muted">Nació el {formatDate(c.fechaNacimiento)}</p>}
                  </div>
                  <StatusChip estado={c.estado} />
                </div>
                <div className="mt-5">
                  <CreditMeter limite={k.limiteCredito} disponible={c.creditoDisponible} usado={c.deuda} moneda={k.moneda} />
                </div>
                <div className="mt-5">
                  <Button
                    icon={ShoppingBag}
                    disabled={c.estado === 'EN_MORA'}
                    onClick={() => {
                      setCliente(c)
                      navigate('/negocio/compra/items')
                    }}
                  >
                    Registrar compra
                  </Button>
                  {c.estado === 'EN_MORA' && <p className="mt-2 text-center text-sm text-danger">Tiene una deuda vencida: debe pagarla antes de comprar.</p>}
                </div>
              </Card>

              <div className="mt-3 space-y-2">
                <LinkRow to={`/negocio/cobros/${c.id}`} icon={<ReceiptText className="size-5" aria-hidden />}>
                  Deuda
                </LinkRow>
                <LinkRow to={`/negocio/cobros/${c.id}/estado-cuenta`} icon={<FileText className="size-5" aria-hidden />}>
                  Estado de cuenta
                </LinkRow>
              </div>

              <SectionTitle>Condiciones</SectionTitle>
              <Card className="py-2">
                <DataList>
                  <DataRow label="Tasa">
                    <Rate value={k.tasa} tipo={k.tipoTasa} periodo={k.periodoTasa} />
                  </DataRow>
                  <DataRow label="Tasa moratoria">
                    <Rate value={k.tasaMoratoria} tipo={k.tipoTasaMoratoria} periodo={k.periodoTasaMoratoria} />
                  </DataRow>
                  <DataRow label="Máx. meses">
                    <span className="num">{k.maxMeses}</span>
                  </DataRow>
                  <DataRow label="Fecha de corte">Día {k.diaCorte}</DataRow>
                  <DataRow label="Fecha de pago">Día {k.diaPago}</DataRow>
                </DataList>
              </Card>

              <SectionTitle>Compras</SectionTitle>
              <QueryView query={compras} loading={<SkeletonList rows={2} />}>
                {(list) => <PurchaseList compras={list} planHref={(x) => `/negocio/compras/${x.id}/plan`} />}
              </QueryView>
            </>
          )
        }}
      </QueryView>
    </ScreenLayout>
  )
}
