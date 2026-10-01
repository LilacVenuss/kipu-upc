import { Check, ChevronRight, Plus, Users } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { useClientes } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { Money, Rate } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { cn } from '@/shared/lib/cn'
import { cicloDeCompra } from '@/shared/lib/credito'
import { gtMoney } from '@/shared/lib/decimal'
import { formatShortDate, todayISO } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { SearchField } from '@/shared/ui/inputs'
import { CancelarCompra, CompraStepper } from './shared'

export default function CompraClientePage() {
  const [q, setQ] = useState('')
  const query = useClientes(useDeferredValue(q))
  const { cliente, setCliente } = useCompraDraft()
  const navigate = useNavigate()
  const hoy = todayISO()

  return (
    <ScreenLayout
      title="Registrar compra"
      back="/negocio"
      actions={<CancelarCompra />}
      header={
        <div className="space-y-4">
          <CompraStepper paso={0} />
          {/* Registrar un cliente nuevo sin salir de la compra: al guardarlo vuelve aquí ya elegido */}
          <Link
            to="/negocio/clientes/nuevo"
            state={{ desdeCompra: true }}
            className="pressable flex items-center gap-3.5 rounded-[22px] bg-kipu-mint-50 p-3 ring-1 ring-kipu-mint ring-inset"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#C9F5DE] text-kipu-dark" aria-hidden>
              <Plus className="size-6" strokeWidth={2.25} />
            </span>
            <span className="flex-1 text-[17px] font-semibold text-text">Nuevo cliente</span>
            <ChevronRight className="size-5 text-kipu-dark" strokeWidth={2.25} aria-hidden />
          </Link>
          <SearchField value={q} onChange={setQ} placeholder="Nombre o DNI" label="Buscar cliente" />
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
                // Con deuda vencida no puede comprar hasta pagarla; sin crédito disponible tampoco
                const enMora = c.estado === 'EN_MORA'
                const sinCredito = !gtMoney(c.creditoDisponible, '0')
                const bloqueado = enMora || sinCredito
                const ciclo = cicloDeCompra(hoy, c.condiciones.diaCorte, c.condiciones.diaPago)
                return (
                  <li key={c.id} className="rise" style={{ '--i': i } as React.CSSProperties}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={sel}
                      disabled={bloqueado}
                      onClick={() => setCliente(c)}
                      className={cn(
                        'pressable flex w-full items-center gap-3.5 rounded-card bg-surface p-4 text-left shadow-card ring-inset disabled:pointer-events-none',
                        sel ? 'ring-2 ring-primary-strong' : 'ring-1 ring-transparent',
                        bloqueado && 'opacity-70',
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
                        <span className="flex items-center gap-2">
                          <span className="min-w-0 truncate text-[17px] font-semibold">{c.nombre}</span>
                          {enMora && <StatusChip estado="EN_MORA" />}
                        </span>
                        {enMora ? (
                          <span className="block text-[15px] text-danger">Debe pagar su deuda vencida para comprar</span>
                        ) : sinCredito ? (
                          <span className="block text-[15px] text-danger">Sin crédito disponible</span>
                        ) : (
                          <>
                            <span className="block text-[15px] whitespace-nowrap text-muted">
                              Disponible <Money value={c.creditoDisponible} moneda={c.condiciones.moneda} className="text-[15px] font-semibold text-text" />
                            </span>
                            <span className="block text-sm whitespace-nowrap text-muted">
                              Corte <span className="num font-semibold text-text">{formatShortDate(ciclo.fechaCorte)}</span> · Pago{' '}
                              <span className="num font-semibold text-text">{formatShortDate(ciclo.fechaPago)}</span>
                            </span>
                            <span className="block text-sm whitespace-nowrap text-muted">
                              <Rate value={c.condiciones.tasa} tipo={c.condiciones.tipoTasa} periodo={c.condiciones.periodoTasa} className="font-semibold text-text" /> ·{' '}
                              {c.condiciones.moneda === 'PEN' ? 'Soles' : 'Dólares'}
                            </span>
                          </>
                        )}
                      </span>
                      {!bloqueado && <ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={2} aria-hidden />}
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
