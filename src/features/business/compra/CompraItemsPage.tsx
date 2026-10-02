import { CircleAlert, PackageOpen } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { draftTotal, useCompraDraft } from '@/app/stores/compraDraft'
import { ItemThumb } from '@/features/business/catalogo/ItemThumb'
import type { TipoItem } from '@/models'
import { useCatalogo, useCliente } from '@/services/queries'
import { Money } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { gtMoney } from '@/shared/lib/decimal'
import { Button } from '@/shared/ui/Button'
import { QuantityStepper, SearchField, SegmentedControl } from '@/shared/ui/inputs'
import { CancelarCompra, CompraStepper } from './shared'

export default function CompraItemsPage() {
  const draft = useCompraDraft()
  const navigate = useNavigate()
  const [tipo, setTipo] = useState<TipoItem>('PRODUCTO')
  const [q, setQ] = useState('')
  const catalogo = useCatalogo({ tipo, q: useDeferredValue(q), soloActivos: true })
  // Crédito disponible actualizado desde el servicio
  const clienteQuery = useCliente(draft.clienteNuevo ? undefined : draft.cliente?.id)

  if (!draft.cliente) return <Navigate to="/negocio/compra/cliente" replace />

  const cliente = clienteQuery.data ?? draft.cliente
  const moneda = cliente.condiciones.moneda
  const total = draftTotal(draft.items)
  const excede = gtMoney(total, cliente.creditoDisponible)
  const cantidad = (id: string) => draft.items.find((i) => i.itemId === id)?.cantidad ?? 0

  return (
    <ScreenLayout
      title={cliente.nombre}
      back="/negocio/compra/cliente"
      actions={<CancelarCompra />}
      header={
        <div className="space-y-3">
          <CompraStepper paso={1} />
          <SegmentedControl
            label="Tipo"
            value={tipo}
            onChange={setTipo}
            options={[
              { value: 'PRODUCTO', label: 'Productos' },
              { value: 'SERVICIO', label: 'Servicios' },
            ]}
          />
          <SearchField value={q} onChange={setQ} placeholder="Buscar" />
        </div>
      }
      footer={
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <div className="text-xs font-semibold text-muted">Total</div>
              <Money value={total} moneda={moneda} size="md" className={excede ? 'text-danger' : undefined} />
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold text-muted">Disponible</div>
              <Money value={cliente.creditoDisponible} moneda={moneda} />
            </div>
          </div>
          {excede && (
            <p role="alert" className="flex items-center gap-2 px-1 text-sm font-semibold text-danger">
              <CircleAlert className="size-4.5" aria-hidden />
              Supera el crédito disponible
            </p>
          )}
          <Button disabled={draft.items.length === 0 || excede} onClick={() => navigate('/negocio/compra/modalidad')}>
            Continuar
          </Button>
        </div>
      }
    >
      <div className="pb-16">
        <QueryView query={catalogo}>
          {(items) =>
            items.length === 0 ? (
              <EmptyState icon={PackageOpen} title="Sin resultados" />
            ) : (
              <ul className="space-y-3">
                {items.map((it) => {
                  const n = cantidad(it.id)
                  const sinStock = it.tipo === 'PRODUCTO' && it.stock === 0
                  return (
                    <li key={it.id} className="flex items-center gap-3 rounded-card bg-surface p-3 pl-4 shadow-card">
                      <ItemThumb item={it} className="size-11" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{it.nombre}</div>
                        {/* Precio de crédito: es el que se cobra en una compra al crédito */}
                        <div className="text-sm text-muted">
                          Crédito <Money value={it.precioCredito} moneda={moneda} className="text-sm font-semibold text-text" />
                        </div>
                        {it.tipo === 'PRODUCTO' && (
                          <div className={sinStock ? 'text-sm font-semibold text-danger' : 'text-sm text-muted'}>
                            Stock: <span className="num font-semibold">{it.stock}</span>
                          </div>
                        )}
                      </div>
                      {sinStock ? (
                        <StatusChip estado="SIN_STOCK" />
                      ) : (
                        <QuantityStepper
                          label={it.nombre}
                          value={n}
                          max={it.tipo === 'PRODUCTO' ? it.stock : undefined}
                          onChange={(v) => draft.setCantidad(it, v)}
                        />
                      )}
                    </li>
                  )
                })}
              </ul>
            )
          }
        </QueryView>
      </div>
    </ScreenLayout>
  )
}
