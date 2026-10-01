import { CalendarClock, CalendarRange, ChevronDown, ListOrdered, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import type { Compra, DesgloseDeuda, EstadoCuenta, Simulacion } from '@/models'
import { BreakdownList, DataList, DataRow, QuipuTimeline } from '@/shared/components/finance'
import { Money, Rate } from '@/shared/components/Money'
import { EmptyState } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { formatDate, formatShortDate } from '@/shared/lib/format'
import { Card, SectionTitle } from '@/shared/ui/Card'
import { Chip } from '@/shared/ui/Chip'

export const INFO = {
  capital: 'Suma de las compras pendientes, sin intereses.',
  interes: 'Interés compensatorio según la tasa pactada.',
  mora: 'Interés moratorio por pagar después de la fecha de pago.',
  diasMora: 'Días transcurridos desde la fecha de pago vencida.',
  gracia: 'Días entre la compra y la fecha de corte.',
  cuota: 'Monto fijo mensual calculado por el sistema.',
}

export function ModalidadChip({ compra }: { compra: Pick<Compra, 'modalidad' | 'plazo'> }) {
  return compra.modalidad === 'EN_MESES' ? (
    <Chip tone="neutral" icon={CalendarRange}>
      {compra.plazo} meses
    </Chip>
  ) : (
    <Chip tone="neutral" icon={CalendarClock}>
      Al corte
    </Chip>
  )
}

/* ---------- Compras (Detalle cliente, Mis compras) ---------- */

export function PurchaseList({ compras, planHref }: { compras: Compra[]; planHref?: (c: Compra) => string }) {
  if (compras.length === 0) return <EmptyState icon={ShoppingBag} title="Sin compras" />
  return (
    <ul className="space-y-3">
      {compras.map((c, i) => (
        <li key={c.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
          <details className="group rounded-card bg-surface shadow-card">
            <summary className="flex min-h-18 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex-1">
                {c.tienda && <div className="truncate text-sm font-semibold text-text">{c.tienda}</div>}
                <div className="text-sm text-muted">{formatDate(c.fecha)}</div>
                <Money value={c.total} moneda={c.moneda} size="md" />
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusChip estado={c.estado} />
                <ModalidadChip compra={c} />
              </div>
              <ChevronDown className="size-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden />
            </summary>
            <div className="border-t border-line px-4 pt-2 pb-4">
              <ul className="divide-y divide-line">
                {c.items.map((it) => (
                  <li key={it.itemId} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
                    <span className="min-w-0 truncate">
                      <span className="num font-semibold">{it.cantidad}×</span> {it.nombre}
                    </span>
                    <Money value={it.subtotal} moneda={c.moneda} />
                  </li>
                ))}
              </ul>
              {planHref && c.modalidad === 'EN_MESES' && (
                <Link to={planHref(c)} className="pressable mt-2 flex h-11 items-center justify-center gap-2 rounded-full bg-surface-soft text-sm font-semibold text-kipu-dark">
                  <ListOrdered className="size-4.5" aria-hidden />
                  Plan de pagos
                </Link>
              )}
            </div>
          </details>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Deuda (Detalle deuda) ---------- */

export function DebtBreakdown({ deuda }: { deuda: DesgloseDeuda }) {
  const m = deuda.moneda
  return (
    <>
      <Card className="bg-kipu-dark text-white">
        <div className="text-sm font-semibold text-kipu-mint">Deuda total</div>
        <Money value={deuda.total} moneda={m} size="xl" className="mt-2 block" />
        {deuda.diasMora > 0 && (
          <div className="mt-4">
            <Chip tone="danger">{deuda.diasMora} días de mora</Chip>
          </div>
        )}
      </Card>
      <Card className="mt-3">
        <BreakdownList
          moneda={m}
          total={deuda.total}
          lines={[
            { label: 'Capital', value: deuda.capital, info: INFO.capital },
            { label: 'Interés compensatorio', value: deuda.interesCompensatorio, info: INFO.interes },
            { label: 'Interés moratorio', value: deuda.interesMoratorio, info: INFO.mora, tone: deuda.diasMora > 0 ? 'danger' : undefined },
          ]}
        />
        <DataList className="mt-2 border-t border-line">
          <DataRow label="Días de mora" info={INFO.diasMora}>
            <span className="num">{deuda.diasMora}</span>
          </DataRow>
        </DataList>
      </Card>
    </>
  )
}

/* ---------- Estado de cuenta (negocio y cliente) ---------- */

export function StatementView({ estado }: { estado: EstadoCuenta }) {
  const m = estado.moneda
  return (
    <>
      <Card>
        <p className="text-lg font-bold">{estado.cliente.nombre}</p>
        <p className="num text-sm text-muted">{estado.cliente.documento}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-surface-soft p-3">
            <div className="text-xs font-semibold text-muted">Fecha de corte</div>
            <div className="font-bold">{formatDate(estado.fechaCorte)}</div>
          </div>
          <div className="rounded-2xl bg-surface-soft p-3">
            <div className="text-xs font-semibold text-muted">Fecha de pago</div>
            <div className="font-bold">{formatDate(estado.fechaPago)}</div>
          </div>
        </div>
      </Card>

      <SectionTitle>Compras</SectionTitle>
      {estado.compras.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="Sin compras pendientes" />
      ) : (
        <Card className="py-2">
          <ol className="divide-y divide-line">
            {estado.compras.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <span className="w-14 shrink-0 text-sm font-semibold text-muted">{formatShortDate(c.fecha)}</span>
                <span className="min-w-0 flex-1 truncate text-[15px]">{c.items.map((i) => i.nombre).join(', ')}</span>
                <Money value={c.total} moneda={m} />
              </li>
            ))}
          </ol>
        </Card>
      )}

      <SectionTitle>Resumen</SectionTitle>
      <Card>
        <BreakdownList
          moneda={m}
          total={estado.total}
          totalLabel="Total"
          lines={[
            { label: 'Capital / compras', value: estado.totalCompras, info: INFO.capital },
            { label: 'Intereses', value: estado.intereses, info: INFO.interes },
            { label: 'Mora', value: estado.mora, info: INFO.mora, tone: estado.mora !== '0.00' ? 'danger' : undefined },
          ]}
        />
      </Card>
    </>
  )
}

/* ---------- Plan de pagos / simulación ---------- */

export function PaymentPlanView({ plan }: { plan: Simulacion }) {
  const m = plan.moneda
  const enMeses = plan.modalidad === 'EN_MESES'
  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-muted">{enMeses ? 'Cuota' : 'Monto a pagar'}</div>
            <Money value={plan.cuota} moneda={m} size="xl" className="mt-1 block" />
          </div>
          <ModalidadChip compra={{ modalidad: plan.modalidad, plazo: plan.plazo }} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-surface-soft p-3">
            <div className="text-xs font-semibold text-muted">Capital</div>
            <Money value={plan.capital} moneda={m} className="font-bold" />
          </div>
          <div className="rounded-2xl bg-surface-soft p-3">
            <div className="text-xs font-semibold text-muted">Plazo</div>
            <div className="num font-bold">
              {plan.plazo} {plan.plazo === 1 ? 'mes' : 'meses'}
            </div>
          </div>
        </div>
      </Card>

      <Card className="mt-3 py-2">
        <DataList>
          <DataRow label="Tipo de tasa">{plan.tipoTasa === 'EFECTIVA' ? 'Efectiva' : 'Nominal'}</DataRow>
          <DataRow label="Tasa">
            <Rate value={plan.tasa} tipo={plan.tipoTasa} periodo={plan.periodoTasa} />
          </DataRow>
          <DataRow label="Fecha de compra">{formatDate(plan.fechaCompra)}</DataRow>
          <DataRow label="Fecha de corte">{formatDate(plan.fechaCorte)}</DataRow>
          <DataRow label="Fecha de pago">{formatDate(plan.fechaPago)}</DataRow>
          <DataRow label="Período de gracia" info={INFO.gracia}>
            <span className="num">{plan.periodoGracia} días</span>
          </DataRow>
        </DataList>
      </Card>

      <SectionTitle>Cronograma</SectionTitle>
      <QuipuTimeline cuotas={plan.cronograma} moneda={m} />
    </>
  )
}
