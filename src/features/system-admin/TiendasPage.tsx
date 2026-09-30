import {
  Apple,
  ArrowRight,
  Beef,
  Croissant,
  Drumstick,
  Fish,
  LogOut,
  MapPin,
  Package,
  Plus,
  Scissors,
  ShoppingBasket,
  Sparkles,
  Store,
  Wine,
  type LucideIcon,
} from 'lucide-react'
import { useDeferredValue, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useLogout } from '@/app/useLogout'
import type { Tienda } from '@/models'
import { useTiendas } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { cn } from '@/shared/lib/cn'
import { ButtonLink, IconButton } from '@/shared/ui/Button'
import { SearchField } from '@/shared/ui/inputs'
import { Skeleton } from '@/shared/ui/Skeleton'

const ICONO_RUBRO: Record<string, LucideIcon> = {
  Supermercado: ShoppingBasket,
  Frutería: Apple,
  Carnicería: Beef,
  Pollería: Drumstick,
  Pescadería: Fish,
  Panadería: Croissant,
  Bazar: Package,
  Licorería: Wine,
  Peluquería: Scissors,
  Spa: Sparkles,
}

const dos = (n: number) => String(n).padStart(2, '0')

function StatCard({ label, value, detail, marker, tone }: { label: string; value: number; detail: string; marker: ReactNode; tone?: 'active' }) {
  return (
    <div className="rounded-card bg-surface p-3.5 shadow-card">
      <div className="flex items-center justify-between gap-1">
        <span className={cn('text-[11px] font-bold tracking-[0.06em]', tone === 'active' ? 'text-kipu-dark' : 'text-muted')}>{label}</span>
        {marker}
      </div>
      <div className="num mt-1.5 text-[28px] leading-none font-extrabold text-kipu-dark">{dos(value)}</div>
      <div className={cn('mt-1.5 text-[13px]', tone === 'active' ? 'font-medium text-primary-strong' : 'text-muted')}>{detail}</div>
    </div>
  )
}

function Resumen({ tiendas }: { tiendas: Tienda[] }) {
  const activas = tiendas.filter((t) => t.estado === 'ACTIVA').length
  return (
    <div className="mb-4 grid grid-cols-3 gap-2.5">
      <StatCard label="TOTAL" value={tiendas.length} detail="Registradas" marker={<Store className="size-4 text-muted" strokeWidth={1.75} aria-hidden />} />
      <StatCard label="ACTIVAS" value={activas} detail="En operación" tone="active" marker={<span className="size-2 rounded-full bg-primary-strong" aria-hidden />} />
      <StatCard label="INACTIVAS" value={tiendas.length - activas} detail="Dadas de baja" marker={<span className="size-2 rounded-full bg-muted/50" aria-hidden />} />
    </div>
  )
}

function TiendaCard({ tienda: t, index }: { tienda: Tienda; index: number }) {
  const Icono = ICONO_RUBRO[t.rubro] ?? Store
  return (
    <li className="rise" style={{ '--i': index } as CSSProperties}>
      <Link to={`/sistema/tiendas/${t.id}`} className="pressable flex items-center gap-3.5 rounded-card bg-surface p-3.5 shadow-card">
        <Avatar name={t.nombre} className="size-16 rounded-2xl text-lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[17px] font-bold text-kipu-dark">{t.nombre}</span>
            <StatusChip estado={t.estado} />
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-kipu-dark/85">
            <Icono className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="truncate">{t.rubro}</span>
          </div>
          {t.direccion && (
            <div className="flex items-center gap-1.5 text-[13px] text-muted">
              <MapPin className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
              <span className="truncate">{t.direccion}</span>
            </div>
          )}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-kipu-dark text-white" aria-hidden>
          <ArrowRight className="size-5" strokeWidth={2.25} />
        </span>
      </Link>
    </li>
  )
}

export default function TiendasPage() {
  const [q, setQ] = useState('')
  const todas = useTiendas('')
  const query = useTiendas(useDeferredValue(q))
  const logout = useLogout()
  const total = todas.data?.length

  return (
    <ScreenLayout
      title="Tiendas"
      large
      titleAside={
        total !== undefined && (
          <span className="num inline-flex h-8 shrink-0 items-center rounded-full bg-kipu-mint-50 px-3.5 text-sm font-bold text-kipu-dark ring-1 ring-kipu-mint ring-inset">
            {total} {total === 1 ? 'comercio' : 'comercios'}
          </span>
        )
      }
      actions={<IconButton icon={LogOut} label="Cerrar sesión" onClick={logout} />}
      footer={
        <ButtonLink to="/sistema/tiendas/nueva" icon={Plus}>
          Registrar tienda
        </ButtonLink>
      }
    >
      {todas.data ? (
        <Resumen tiendas={todas.data} />
      ) : (
        <div className="mb-4 grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((n) => (
            <Skeleton key={n} className="h-26 rounded-card" />
          ))}
        </div>
      )}

      <div className="mb-4">
        <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre, rubro o dirección" label="Buscar tienda" />
      </div>

      <QueryView query={query}>
        {(tiendas) =>
          tiendas.length === 0 ? (
            <EmptyState icon={Store} title={q ? 'Sin resultados' : 'Sin tiendas'} />
          ) : (
            <ul className="space-y-3">
              {tiendas.map((t, i) => (
                <TiendaCard key={t.id} tienda={t} index={i} />
              ))}
            </ul>
          )
        }
      </QueryView>
    </ScreenLayout>
  )
}
