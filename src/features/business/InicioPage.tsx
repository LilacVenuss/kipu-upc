import { CalendarCheck, CalendarDays, ChevronRight, CircleAlert, ReceiptText, ShoppingBag, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { useSessionStore } from '@/app/stores/session'
import type { Moneda, ProximoPago } from '@/models'
import { useResumenNegocio } from '@/services/queries'
import { InfoTip } from '@/shared/components/InfoTip'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { AppBar } from '@/shared/layouts/AppBar'
import { cn } from '@/shared/lib/cn'
import { todayISO } from '@/shared/lib/format'
import { Skeleton } from '@/shared/ui/Skeleton'

/* Acento naranja del rol Admin Negocio (texto #C2410C sobre #FFEDD5 pasa AA) */
const naranja = 'bg-[#FFEDD5] text-[#C2410C]'
const menta = 'bg-kipu-mint-50 text-primary-strong'

/* ---------- Fondo: malla de degradados (Aurora, estática) en crema, durazno, naranja y menta ---------- */

const AURORA = [
  // naranja/durazno detrás del robot y hacia la derecha, como en el diseño
  'radial-gradient(42% 38% at 92% 30%, rgb(253 186 116 / 0.55) 0%, rgb(253 186 116 / 0) 70%)',
  // menta suave arriba al centro, detrás de la cabeza
  'radial-gradient(38% 26% at 58% 10%, rgb(167 243 208 / 0.45) 0%, rgb(167 243 208 / 0) 70%)',
  // durazno bajo el saludo, hacia el borde izquierdo
  'radial-gradient(55% 28% at 18% 50%, rgb(254 215 170 / 0.6) 0%, rgb(254 215 170 / 0) 70%)',
  // luz blanca arriba a la izquierda para que el texto se lea
  'radial-gradient(50% 36% at 6% 8%, #FFFFFF 0%, rgb(255 255 255 / 0) 70%)',
  'linear-gradient(180deg, #FFF8F1 0%, #FFFBF7 55%, var(--color-bg) 100%)',
].join(', ')

function Fondo() {
  return <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px]" style={{ backgroundImage: AURORA }} />
}

/* ---------- Tarjeta "Por cobrar" ---------- */

function PorCobrar({ monto, moneda }: { monto: string; moneda: Moneda }) {
  return (
    <div className="relative overflow-hidden rounded-[24px] bg-primary px-4 pt-3.5 pb-4 text-on-primary shadow-[0_12px_28px_rgb(22_224_133/0.35)]">
      {/* Brillo suave para dar volumen sin competir con el dato */}
      <div aria-hidden className="absolute -top-16 -right-10 size-44 rounded-full bg-white/30 blur-2xl" />
      {/* Toda la tarjeta lleva a Cuentas por cobrar; la ayuda (i) queda por encima */}
      <Link to="/negocio/cobros" aria-label="Ver cuentas por cobrar" className="absolute inset-0 z-10 rounded-[24px]" />
      <div className="relative flex items-center gap-2">
        <ReceiptText className="size-5" strokeWidth={1.75} aria-hidden />
        <span className="text-[15px] font-semibold">Por cobrar</span>
        <span className="relative z-20 [&_button]:text-on-primary/80 [&_button:hover]:text-on-primary">
          <InfoTip label="Por cobrar" text="Suma de lo que te deben todos tus clientes: capital, interés y mora." />
        </span>
        <ChevronRight className="ml-auto size-5 text-on-primary/70" strokeWidth={2.25} aria-hidden />
      </div>
      <div className="relative mt-2">
        <div className="min-w-0">
          {/* Cifra principal: dígitos proporcionales (no tabulares) a tamaño grande */}
          <Money value={monto} moneda={moneda} size="xl" className="block text-[32px] leading-none font-extrabold tracking-tight [font-variant-numeric:normal]" />
          <p className="mt-1.5 text-[13px] font-medium text-on-primary/80">Total pendiente de cobro</p>
        </div>
      </div>
    </div>
  )
}

/* ---------- Indicadores y accesos ---------- */

function Indicador({ to, icon: Icon, tono, titulo, valor, unidad }: { to?: string; icon: LucideIcon; tono: string; titulo: string; valor: number; unidad: string }) {
  const contenido = (
    <>
      <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-full', tono)} aria-hidden>
        <Icon className="size-6" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-text">{titulo}</span>
        <span className="num block text-[30px] leading-tight font-extrabold text-kipu-dark">{valor}</span>
        <span className="block text-sm text-muted">{unidad}</span>
      </span>
      {to && <ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={2} aria-hidden />}
    </>
  )
  const clase = 'flex items-center gap-3 rounded-[22px] bg-white p-4 shadow-[0_10px_30px_rgb(6_78_59/0.07)]'
  return to ? (
    <Link to={to} className={cn('pressable', clase)}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  )
}

/* ---------- Próximos pagos ---------- */

function vence(fecha: string) {
  const dias = Math.round((Date.parse(fecha) - Date.parse(todayISO())) / 86_400_000)
  if (dias <= 0) return 'Vence hoy'
  if (dias === 1) return 'Vence mañana'
  return `Vence en ${dias} días`
}

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

function ProximosPagos({ pagos, moneda }: { pagos: ProximoPago[]; moneda: Moneda }) {
  return (
    <section aria-labelledby="proximos-pagos" className="rounded-[24px] bg-white p-4 shadow-[0_10px_30px_rgb(6_78_59/0.07)]">
      <div className="flex items-center gap-3">
        <CalendarDays className="size-6 text-primary-strong" strokeWidth={1.75} aria-hidden />
        <h2 id="proximos-pagos" className="flex-1 text-[17px] font-bold text-text">
          Próximos pagos
        </h2>
        <Link to="/negocio/cobros" className="-mr-2 inline-flex h-11 items-center gap-0.5 rounded-full px-2 text-sm font-semibold text-primary-strong">
          Ver todos
          <ChevronRight className="size-4" strokeWidth={2.25} aria-hidden />
        </Link>
      </div>
      {pagos.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-surface-soft px-4 py-5 text-center text-sm text-muted">No hay pagos por vencer</p>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
          {pagos.slice(0, 3).map((p, i) => (
            <li key={p.clienteId}>
              <Link to={`/negocio/cobros/${p.clienteId}`} className="pressable flex items-center gap-3 px-3.5 py-3">
                <span
                  aria-hidden
                  className={cn('flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold', i % 2 === 0 ? 'bg-kipu-mint-50 text-kipu-dark' : naranja)}
                >
                  {iniciales(p.cliente)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-text">{p.cliente}</span>
                  <span className="block text-sm text-muted">{vence(p.fecha)}</span>
                </span>
                <Money value={p.monto} moneda={moneda} className="text-[15px] font-semibold text-text" />
                <ChevronRight className="size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Inicio del Admin Negocio: saludo, por cobrar, indicadores, registrar compra y próximos pagos. */
export default function InicioPage() {
  const nombre = useSessionStore((s) => s.sesion?.nombre ?? '')
  const query = useResumenNegocio()

  useEffect(() => {
    document.title = 'Inicio · Kipu'
  }, [])

  return (
    <div className="relative min-h-[calc(100dvh-var(--nav-h,0px))] overflow-x-clip">
      <Fondo />

      <div className="relative px-4 pt-[env(safe-area-inset-top)] pb-6">
        <AppBar transparente />

        {/* Saludo con el robot Kipu */}
        <div className="relative h-[176px]">
          <div className="relative z-10 max-w-[48%] pt-5">
            <h1 className="text-[40px] leading-none font-extrabold tracking-tight text-[#0F2A22]">Hola</h1>
            <p className="mt-1.5 truncate text-lg font-medium text-text/85">{nombre}</p>
            <span className={cn('mt-2.5 inline-flex h-8 max-w-full items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold', naranja)}>
              <UserRound className="size-4 shrink-0" strokeWidth={2.25} fill="currentColor" aria-hidden />
              <span className="truncate">Administrador del Negocio</span>
            </span>
          </div>
          <img
            src="/negocio-robot.webp"
            alt=""
            width={584}
            height={313}
            className="pointer-events-none absolute -right-2 -bottom-3 w-[66%] max-w-[330px] select-none"
          />
        </div>

        <QueryView
          query={query}
          loading={
            <div className="relative z-10 space-y-3">
              <Skeleton className="h-44 rounded-[28px]" />
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-28 rounded-[22px]" />
                <Skeleton className="h-28 rounded-[22px]" />
              </div>
            </div>
          }
        >
          {(r) => (
            <div className="relative z-10 space-y-3">
              <PorCobrar monto={r.porCobrar} moneda={r.moneda} />

              <div className="grid grid-cols-2 gap-3">
                <Indicador to="/negocio/cobros" icon={CircleAlert} tono="bg-danger-soft text-danger" titulo="En mora" valor={r.clientesEnMora} unidad={r.clientesEnMora === 1 ? 'cliente' : 'clientes'} />
                <Indicador icon={CalendarCheck} tono={menta} titulo="Hoy" valor={r.comprasHoy} unidad={r.comprasHoy === 1 ? 'compra' : 'compras'} />
              </div>

              <Link
                to="/negocio/compra/cliente"
                className="pressable flex h-14 items-center gap-3 rounded-full bg-primary px-6 text-lg font-semibold text-on-primary shadow-[0_6px_16px_rgb(22_224_133/0.28)]"
              >
                <ShoppingBag className="size-6 shrink-0" strokeWidth={2} aria-hidden />
                <span className="flex-1 text-center">Registrar compra</span>
                <ChevronRight className="size-6 shrink-0" strokeWidth={2.25} aria-hidden />
              </Link>

              <ProximosPagos pagos={r.proximosPagos} moneda={r.moneda} />
            </div>
          )}
        </QueryView>
      </div>
    </div>
  )
}
