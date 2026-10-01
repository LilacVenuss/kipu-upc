import { CalendarCheck, CalendarDays, ChevronRight, CircleAlert, ReceiptText, ShoppingBag, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { useSessionStore } from '@/app/stores/session'
import type { Moneda, ProximoPago } from '@/models'
import { useResumenNegocio } from '@/services/queries'
import { InfoTip } from '@/shared/components/InfoTip'
import { Avatar } from '@/shared/components/KipuLogo'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { AppBar } from '@/shared/layouts/AppBar'
import { cn } from '@/shared/lib/cn'
import { todayISO } from '@/shared/lib/format'
import { Skeleton } from '@/shared/ui/Skeleton'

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
    <div
      className={cn(
        'relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#F4FEF9] to-[#E6FCF1] p-4 text-kipu-dark ring-1 ring-[#86EFAC] ring-inset',
        'shadow-[0_12px_28px_rgb(22_224_133/0.18)] transition-[filter,box-shadow] duration-150',
        // Respuesta al tocar y foco de teclado del enlace que cubre la tarjeta
        'has-[>a:active]:shadow-[0_4px_12px_rgb(22_224_133/0.18)] has-[>a:active]:brightness-[0.97] has-[>a:focus-visible]:ring-2 has-[>a:focus-visible]:ring-kipu-dark',
      )}
    >
      {/* Adorno del diseño: barras tenues de fondo (no representan datos) */}
      <div aria-hidden className="absolute right-20 bottom-0 flex items-end gap-1.5">
        {[22, 36, 52, 66].map((h) => (
          <span key={h} style={{ height: h }} className="w-4 rounded-t-md bg-gradient-to-b from-[#9CF2CB] to-[#9CF2CB]/10" />
        ))}
      </div>
      {/* Toda la tarjeta lleva a Cuentas por cobrar; la ayuda (i) queda por encima */}
      <Link to="/negocio/cobros" aria-label="Ver cuentas por cobrar" className="absolute inset-0 z-10 rounded-[24px] outline-none" />
      <div className="relative flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-white/80 shadow-sm" aria-hidden>
          <ReceiptText className="size-5" strokeWidth={1.75} />
        </span>
        <span className="text-[18px] font-semibold">Por cobrar</span>
        <span className="relative z-20 [&_button]:text-kipu-dark/70 [&_button:hover]:text-kipu-dark">
          <InfoTip label="Por cobrar" text="Suma de lo que te deben todos tus clientes: capital, interés y mora." />
        </span>
      </div>
      <div className="relative mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {/* Cifra principal: dígitos proporcionales (no tabulares) a tamaño grande */}
          <Money value={monto} moneda={moneda} size="xl" className="block text-[42px] leading-none font-extrabold tracking-tight [font-variant-numeric:normal]" />
          <p className="mt-1.5 text-[15px] font-medium text-kipu-dark/80">Total pendiente de cobro</p>
        </div>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-kipu-dark text-white" aria-hidden>
          <ChevronRight className="size-5.5" strokeWidth={2.5} />
        </span>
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
        <span className="block text-[15px] font-semibold whitespace-nowrap text-text">{titulo}</span>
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
          {pagos.slice(0, 3).map((p) => (
            <li key={p.clienteId}>
              <Link to={`/negocio/cobros/${p.clienteId}`} className="pressable flex items-center gap-3 px-3.5 py-3">
                <Avatar name={p.cliente} />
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

        {/* Saludo, acción principal y robot Kipu */}
        <div className="relative pb-4">
          <div className="relative z-10 max-w-[56%] pt-4">
            <h1 className="text-[58px] leading-none font-extrabold tracking-tight text-[#0F2A22]">Hola</h1>
            <p className="mt-1 truncate text-[25px] font-medium text-text">{nombre}</p>
          </div>

          <Link
            to="/negocio/compra/cliente"
            className={cn(
              'pressable relative z-10 mt-4 flex aspect-[1/0.97] w-[47%] max-w-[200px] flex-col justify-between gap-3 rounded-[24px] bg-gradient-to-br from-[#88F3C3] to-[#25D193] p-3.5 text-kipu-dark ring-1 ring-white/50 ring-inset',
              'shadow-[0_14px_30px_rgb(37_209_147/0.35)] transition-[transform,box-shadow,filter] duration-150 active:shadow-[0_4px_12px_rgb(22_224_133/0.25)] active:brightness-[0.97]',
              'outline-none focus-visible:ring-2 focus-visible:ring-kipu-dark focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
            )}
          >
            {/* Onda clara decorativa */}
            <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[24px]">
              <span className="absolute -right-10 -bottom-12 h-28 w-40 rounded-[50%] bg-white/30" />
            </span>
            <span className="relative flex items-start justify-between">
              <span className="flex size-13 items-center justify-center rounded-2xl bg-white/85 shadow-sm" aria-hidden>
                <ShoppingBag className="size-6.5" strokeWidth={2} />
              </span>
              <span className="flex size-11 items-center justify-center rounded-full bg-kipu-dark text-white" aria-hidden>
                <ChevronRight className="size-5" strokeWidth={2.5} />
              </span>
            </span>
            <span className="relative">
              <span className="block text-[26px] leading-[1.02] font-extrabold tracking-tight">Registrar compra</span>
              <span className="mt-1 block text-[16px] leading-snug font-medium text-[#0B5E3C]">Nueva compra al crédito</span>
            </span>
          </Link>

          {/* Rol, en naranja (#C2410C pasa AA sobre el fondo claro), justo encima del robot */}
          {/* Robot con la etiqueta encima, en una sola columna para que nunca se crucen */}
          <div className="pointer-events-none absolute -right-3 -bottom-3 flex w-[56%] flex-col items-end gap-2">
            {/* Etiqueta del rol (texto informativo, no es un botón) */}
            <p className="mr-3 rounded-full bg-[#FFEDD5] px-3.5 py-1.5 text-[14px] font-bold whitespace-nowrap text-[#C2410C] shadow-[0_6px_14px_rgb(194_65_12/0.15)] ring-1 ring-[#FED7AA] ring-inset">
              Administrador de negocio
            </p>
            <img src="/negocio-robot.webp" alt="" width={493} height={654} className="h-auto max-h-[290px] w-full object-contain object-right-bottom select-none" />
          </div>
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

              <ProximosPagos pagos={r.proximosPagos} moneda={r.moneda} />
            </div>
          )}
        </QueryView>
      </div>
    </div>
  )
}
