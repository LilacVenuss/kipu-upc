import { Check, Users } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useNavigate } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { useClientes } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { Money } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'
import { SearchField } from '@/shared/ui/inputs'
import { CancelarCompra, CompraStepper } from './shared'

export default function CompraClientePage() {
  const [q, setQ] = useState('')
  const query = useClientes(useDeferredValue(q))
  const { cliente, setCliente } = useCompraDraft()
  const navigate = useNavigate()

  return (
    <ScreenLayout
      title="Registrar compra"
      back="/negocio"
      actions={<CancelarCompra />}
      header={
        <div className="space-y-4">
          <CompraStepper paso={0} />
          <SearchField value={q} onChange={setQ} placeholder="Nombre o documento" label="Buscar cliente" />
        </div>
      }
      footer={
        <Button disabled={!cliente} onClick={() => navigate('/negocio/compra/items')}>
          Continuar
        </Button>
      }
    >
      <QueryView query={query}>
        {(clientes) =>
          clientes.length === 0 ? (
            <EmptyState icon={Users} title="Sin resultados" />
          ) : (
            <ul className="space-y-3" role="radiogroup" aria-label="Cliente">
              {clientes.map((c, i) => {
                const sel = cliente?.id === c.id
                return (
                  <li key={c.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={sel}
                      onClick={() => setCliente(c)}
                      className={cn(
                        'pressable flex w-full items-center gap-3.5 rounded-card bg-surface p-4 text-left shadow-card ring-inset',
                        sel ? 'ring-2 ring-primary-strong' : 'ring-1 ring-transparent',
                      )}
                    >
                      {sel ? (
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-strong text-white" aria-hidden>
                          <Check className="size-5" strokeWidth={2.75} />
                        </span>
                      ) : (
                        <Avatar name={c.nombre} />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{c.nombre}</span>
                        <span className="text-sm text-muted">
                          Disponible <Money value={c.creditoDisponible} moneda={c.condiciones.moneda} className="text-sm text-text" />
                        </span>
                      </span>
                      {c.estado === 'EN_MORA' && <StatusChip estado="EN_MORA" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )
        }
      </QueryView>
    </ScreenLayout>
  )
}
