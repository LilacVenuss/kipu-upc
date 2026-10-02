import { ChevronRight, ClipboardCheck, MapPin, SlidersHorizontal, Store } from 'lucide-react'
import { useDeferredValue, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { EstadoTienda, Tienda } from '@/models'
import { usePostulaciones, useTiendas } from '@/services/queries'
import { ArrowCircle } from '@/shared/components/ArrowCircle'
import { EmptyState, QueryView } from '@/shared/components/States'
import { AppBar } from '@/shared/layouts/AppBar'
import { cn } from '@/shared/lib/cn'
import { ubicacion } from '@/shared/lib/ubicaciones'
import { SearchField } from '@/shared/ui/inputs'
import { Sheet } from '@/shared/ui/Sheet'
import { Skeleton } from '@/shared/ui/Skeleton'
import { RUBROS } from './TiendaForm'
import { RubroIcon } from './rubros'

type Filtro = 'TODAS' | EstadoTienda

const dos = (n: number) => String(n).padStart(2, '0')

/* ---------- Fondo: menta con ondas verdes y azules ---------- */

function Fondo() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#E3FAF0] via-[#EEFBF6] to-bg" />
      <div className="absolute -top-24 -left-20 size-72 rounded-full bg-white/80 blur-3xl" />
      <div className="absolute -top-16 -right-24 size-80 rounded-full bg-[#BFDBFE]/60 blur-3xl" />
      <div className="absolute top-52 -left-32 h-40 w-[140%] -rotate-6 rounded-[100%] bg-[#A7F3D0]/55 blur-2xl" />
      <div className="absolute top-64 -right-20 h-36 w-[90%] -rotate-12 rounded-[100%] bg-[#93C5FD]/45 blur-2xl" />
    </div>
  )
}

/* ---------- Resumen: tarjetas que también filtran la lista ---------- */

function IconoInactiva() {
  return (
    <span className="relative inline-flex">
      <Store className="size-6" strokeWidth={1.75} />
      <span className="absolute top-1/2 left-1/2 h-0.5 w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-current ring-2 ring-rol-sistema-soft" />
    </span>
  )
}

function StatCard({
  label,
  value,
  detail,
  icon,
  tone,
  activo,
  onClick,
  accion,
  destacado = false,
}: {
  label: string
  value: number
  detail: string
  icon: ReactNode
  tone: 'mint' | 'blue'
  activo: boolean
  onClick: () => void
  /** Texto para lectores de pantalla cuando la tarjeta navega en vez de filtrar */
  accion?: string
  /** Contorno azul permanente para que resalte */
  destacado?: boolean
}) {
  const azul = tone === 'blue'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={accion ? undefined : activo}
      aria-label={`${label}: ${value} ${detail}. ${accion ?? (activo ? 'Filtro aplicado' : 'Filtrar')}`}
      className={cn(
        'pressable rounded-[22px] p-3 text-left shadow-[0_10px_30px_rgb(6_78_59/0.08)] ring-2 backdrop-blur transition-[box-shadow] duration-200',
        destacado ? 'bg-[#EFF6FF]' : 'bg-white/90',
        destacado ? 'ring-rol-sistema' : activo ? (azul ? 'ring-rol-sistema/60' : 'ring-primary-strong/60') : 'ring-transparent',
      )}
    >
      <span className="flex items-start justify-between">
        <span className={cn('flex size-11 items-center justify-center rounded-2xl', azul ? 'bg-rol-sistema-soft text-rol-sistema' : 'bg-kipu-mint-50 text-primary-strong')} aria-hidden>
          {icon}
        </span>
        {/* Flecha solo en la tarjeta que lleva a otra pantalla; las demás filtran */}
        {accion && (
          <span className={cn('flex size-6 items-center justify-center rounded-full', azul ? 'bg-rol-sistema-soft text-rol-sistema' : 'bg-kipu-mint-50 text-primary-strong')} aria-hidden>
            <ChevronRight className="size-4" strokeWidth={2.5} />
          </span>
        )}
      </span>
      <span className={cn('mt-3 block truncate text-xs font-bold', azul ? 'text-rol-sistema' : 'text-kipu-dark/80')}>{label}</span>
      <span className={cn('num mt-0.5 block text-[32px] leading-none font-extrabold', azul ? 'text-rol-sistema' : 'text-kipu-dark')}>{dos(value)}</span>
      <span className="mt-1.5 block truncate text-[13px] text-muted">{detail}</span>
    </button>
  )
}

function Resumen({ tiendas, postulaciones, filtro, onFiltro }: { tiendas: Tienda[]; postulaciones: number; filtro: Filtro; onFiltro: (f: Filtro) => void }) {
  const navigate = useNavigate()
  const activas = tiendas.filter((t) => t.estado === 'ACTIVA').length
  return (
    <div className="grid grid-cols-3 gap-2.5">
      <StatCard
        label="Postulaciones"
        value={postulaciones}
        detail="Por revisar"
        tone="blue"
        destacado
        icon={<ClipboardCheck className="size-6" strokeWidth={1.75} />}
        activo={false}
        onClick={() => navigate('/sistema/postulaciones')}
        accion="Ver postulaciones"
      />
      <StatCard
        label="Activas"
        value={activas}
        detail="En operación"
        tone="mint"
        icon={<Store className="size-6" strokeWidth={1.75} fill="currentColor" fillOpacity={0.25} />}
        activo={filtro === 'ACTIVA'}
        onClick={() => onFiltro(filtro === 'ACTIVA' ? 'TODAS' : 'ACTIVA')}
      />
      <StatCard
        label="Inactivas"
        value={tiendas.length - activas}
        detail="Dadas de baja"
        tone="blue"
        icon={<IconoInactiva />}
        activo={filtro === 'INACTIVA'}
        onClick={() => onFiltro(filtro === 'INACTIVA' ? 'TODAS' : 'INACTIVA')}
      />
    </div>
  )
}

/* ---------- Lista ---------- */

function EstadoChip({ estado }: { estado: EstadoTienda }) {
  const activa = estado === 'ACTIVA'
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold',
        activa ? 'bg-kipu-mint-50 text-kipu-dark ring-1 ring-kipu-mint ring-inset' : 'bg-neutral-soft text-text/80',
      )}
    >
      <span className={cn('size-2 rounded-full', activa ? 'bg-primary-strong' : 'bg-muted')} aria-hidden />
      {activa ? 'Activa' : 'Inactiva'}
    </span>
  )
}

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

function TiendaCard({ tienda: t, index }: { tienda: Tienda; index: number }) {
  // Avatares alternan menta y azul, como en el diseño
  const azul = index % 2 === 1
  const lugar = ubicacion(t.direccion, t.distrito, t.ciudad)
  return (
    <li className="rise" style={{ '--i': index } as CSSProperties}>
      <Link to={`/sistema/tiendas/${t.id}`} className="pressable flex items-center gap-3.5 rounded-[22px] bg-white p-3.5 shadow-[0_10px_30px_rgb(6_78_59/0.07)]">
        <span
          aria-hidden
          className={cn('flex size-16 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold', azul ? 'bg-rol-sistema-soft text-rol-sistema' : 'bg-kipu-mint-50 text-kipu-dark')}
        >
          {iniciales(t.nombre)}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="line-clamp-2 text-[17px] leading-snug font-bold text-kipu-dark">{t.nombre}</span>
            <EstadoChip estado={t.estado} />
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted">
            <RubroIcon rubro={t.rubro} />
            <span className="truncate">{t.rubro}</span>
          </div>
          {lugar && (
            <div className="flex items-center gap-1.5 text-[13px] text-muted">
              <MapPin className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
              <span className="line-clamp-2">{lugar}</span>
            </div>
          )}
        </div>
        <ArrowCircle className="size-11" />
      </Link>
    </li>
  )
}

/* ---------- Filtros ---------- */

function FiltrosSheet({
  open,
  onClose,
  filtro,
  onFiltro,
  rubro,
  onRubro,
}: {
  open: boolean
  onClose: () => void
  filtro: Filtro
  onFiltro: (f: Filtro) => void
  rubro: string
  onRubro: (r: string) => void
}) {
  const opcion = (activo: boolean) =>
    cn('pressable h-10 rounded-full px-4 text-sm font-semibold ring-1 ring-inset', activo ? 'bg-kipu-dark text-white ring-kipu-dark' : 'bg-surface text-kipu-dark ring-line')
  return (
    <Sheet open={open} onClose={onClose} title="Filtrar tiendas">
      <p className="mb-2 text-sm font-semibold text-text">Estado</p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['TODAS', 'Todas'],
            ['ACTIVA', 'Activas'],
            ['INACTIVA', 'Inactivas'],
          ] as const
        ).map(([v, l]) => (
          <button key={v} type="button" aria-pressed={filtro === v} onClick={() => onFiltro(v)} className={opcion(filtro === v)}>
            {l}
          </button>
        ))}
      </div>
      <p className="mt-5 mb-2 text-sm font-semibold text-text">Rubro</p>
      <div className="flex flex-wrap gap-2">
        {['', ...RUBROS].map((r) => (
          <button key={r || 'todos'} type="button" aria-pressed={rubro === r} onClick={() => onRubro(r)} className={opcion(rubro === r)}>
            {r || 'Todos'}
          </button>
        ))}
      </div>
      <button type="button" onClick={onClose} className="pressable mt-6 h-12 w-full rounded-full bg-primary font-semibold text-on-primary">
        Ver resultados
      </button>
    </Sheet>
  )
}

/** Inicio del Admin Sistema: panel con resumen de tiendas y postulaciones, búsqueda y filtros. */
export default function TiendasPage() {
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('TODAS')
  const [rubro, setRubro] = useState('')
  const [verFiltros, setVerFiltros] = useState(false)
  const todas = useTiendas('')
  const postulaciones = usePostulaciones()
  const query = useTiendas(useDeferredValue(q))
  const conFiltros = filtro !== 'TODAS' || rubro !== ''

  useEffect(() => {
    document.title = 'Panel de administración · Kipu'
  }, [])

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-bg">
      <Fondo />

      <div className="relative px-4 pt-[env(safe-area-inset-top)] pb-[max(24px,env(safe-area-inset-bottom))]">
        <AppBar transparente />

        {/* Título con el robot Kipu */}
        <div className="relative h-[160px]">
          <h1 className="relative z-10 max-w-[52%] pt-7 text-[28px] leading-[1.08] font-extrabold tracking-tight text-[#0F2A22]">
            Panel de administración
          </h1>
          {todas.data && (
            <p className="relative z-10 mt-2 text-[15px] font-semibold text-kipu-dark/80">
              <span className="num">{todas.data.length}</span> {todas.data.length === 1 ? 'tienda registrada' : 'tiendas registradas'}
            </p>
          )}
          <img
            src="/admin-robot.webp"
            alt=""
            width={456}
            height={362}
            className="pointer-events-none absolute top-0 -right-1 w-[54%] max-w-[260px] select-none"
          />
        </div>

        <div className="relative z-10">
          {todas.data && postulaciones.data ? (
            <Resumen tiendas={todas.data} postulaciones={postulaciones.data.length} filtro={filtro} onFiltro={setFiltro} />
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              {[0, 1, 2].map((n) => (
                <Skeleton key={n} className="h-36 rounded-[22px]" />
              ))}
            </div>
          )}

          <div className="mt-4 flex items-center gap-2.5">
            <div className="min-w-0 flex-1 [&_input]:bg-white/90 [&_input]:shadow-[0_6px_20px_rgb(6_78_59/0.06)]">
              <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre, rubro o dirección" label="Buscar tienda" />
            </div>
            <button
              type="button"
              onClick={() => setVerFiltros(true)}
              aria-label={conFiltros ? 'Filtros (aplicados)' : 'Filtros'}
              className="pressable relative flex size-12 shrink-0 items-center justify-center rounded-full bg-white/90 text-kipu-dark shadow-[0_6px_20px_rgb(6_78_59/0.06)] ring-1 ring-line ring-inset"
            >
              <SlidersHorizontal className="size-5" strokeWidth={2} aria-hidden />
              {conFiltros && <span className="absolute top-2 right-2 size-2.5 rounded-full bg-rol-sistema ring-2 ring-white" aria-hidden />}
            </button>
          </div>

          <div className="mt-4">
            <QueryView query={query}>
              {(tiendas) => {
                const visibles = tiendas.filter((t) => (filtro === 'TODAS' || t.estado === filtro) && (!rubro || t.rubro === rubro))
                return visibles.length === 0 ? (
                  <EmptyState icon={Store} title={q || conFiltros ? 'Sin resultados' : 'Sin tiendas'} />
                ) : (
                  <ul className="space-y-3">
                    {visibles.map((t, i) => (
                      <TiendaCard key={t.id} tienda={t} index={i} />
                    ))}
                  </ul>
                )
              }}
            </QueryView>
          </div>
        </div>
      </div>

      <FiltrosSheet open={verFiltros} onClose={() => setVerFiltros(false)} filtro={filtro} onFiltro={setFiltro} rubro={rubro} onRubro={setRubro} />
    </div>
  )
}
