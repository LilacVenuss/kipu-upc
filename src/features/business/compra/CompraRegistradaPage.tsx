import { CalendarDays, CalendarRange, ListOrdered, ReceiptText, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { useCliente, usePlan } from '@/services/queries'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { AppBar } from '@/shared/layouts/AppBar'
import { formatDate } from '@/shared/lib/format'
import { ButtonLink } from '@/shared/ui/Button'
import { Skeleton } from '@/shared/ui/Skeleton'

const d = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties

/** Colores de marca para el confeti: verdes Kipu y un dorado de moneda */
const COLORES = ['#16E085', '#00B86B', '#A7F3D0', '#064E3B', '#F5C451']

/**
 * Confeti (poco): cae lento detrás de todo una sola vez, al empezar la animación.
 * Valores fijos por pieza (posición, retraso, duración, giro) para que se vea igual en cada visita.
 */
const CONFETI = Array.from({ length: 22 }, (_, i) => {
  // Pseudoaleatorio estable por pieza (sin correlación entre ejes)
  const r = (n: number) => {
    const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453
    return v - Math.floor(v)
  }
  return {
    x: Math.round(r(1) * 96) + 2,
    y: Math.round(r(7) * 70) + 10,
    delay: Math.round(100 + r(2) * 700),
    dur: Math.round(3800 + r(3) * 2400),
    drift: Math.round((r(4) - 0.5) * 90),
    giro: Math.round(360 + r(5) * 540) * (i % 2 ? 1 : -1),
    color: COLORES[i % COLORES.length],
    ancho: i % 3 === 0 ? 7 : 6,
    alto: i % 3 === 0 ? 7 : 11,
    redondo: i % 3 === 0,
  }
})

function Confeti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {CONFETI.map((c, i) => (
        <span
          key={i}
          className="confeti absolute"
          style={
            {
              left: `${c.x}%`,
              width: c.ancho,
              height: c.alto,
              background: c.color,
              borderRadius: c.redondo ? '9999px' : '2px',
              '--y': `${c.y}%`,
              '--d': `${c.delay}ms`,
              '--t': `${c.dur}ms`,
              '--drift': `${c.drift}px`,
              '--giro': `${c.giro}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

function Fila({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3.5 py-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-kipu-mint-50 text-kipu-green" aria-hidden>
        <Icon className="size-5.5" strokeWidth={1.9} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-muted">{label}</span>
        <span className="block text-[17px] font-bold text-text">{children}</span>
      </span>
    </li>
  )
}

/** Éxito de la compra (mockup del usuario): el robot sube de un salto y el resumen sube con él. Animación en CSS (`exito-*`). */
export default function CompraRegistradaPage() {
  const { compraId = '' } = useParams()
  const plan = usePlan(compraId)
  const compra = plan.data?.compra
  const cliente = useCliente(compra?.clienteId)
  const enMeses = compra?.modalidad === 'EN_MESES'
  const reset = useCompraDraft((s) => s.reset)

  useEffect(() => reset(), [reset])
  useEffect(() => {
    document.title = 'Compra registrada · Kipu'
  }, [])

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-[linear-gradient(180deg,#F1FBF6_0%,var(--color-bg)_70%)] px-4 pt-[env(safe-area-inset-top)] pb-[max(16px,env(safe-area-inset-bottom))]">
      <Confeti />
      <AppBar />

      <main className="relative z-10 flex flex-1 flex-col items-center">
        {/* Robot: sube de un salto desde abajo y queda flotando */}
        <div className="relative mt-5 h-[208px] w-[208px]">
          <span aria-hidden className="exito-halo absolute inset-2 rounded-full bg-[radial-gradient(circle,rgb(167_243_208/0.75)_0%,rgb(167_243_208/0.45)_50%,rgb(167_243_208/0)_71%)]" />
          <img src="/exito-robot.webp" alt="" width={269} height={317} className="exito-robot relative mx-auto h-full w-auto" />
        </div>

        <h1
          className="exito-sube mt-3 text-center text-[28px] leading-tight font-extrabold tracking-tight text-balance text-[#0F2A22] focus:outline-none"
          style={d(260)}
          tabIndex={-1}
          ref={(el) => el?.focus()}
        >
          ¡Compra registrada con éxito!
        </h1>
        <p className="exito-sube mt-1.5 text-center text-[15px] text-muted" style={d(360)}>
          La operación fue guardada correctamente.
        </p>

        <div className="exito-sube mt-5 w-full" style={d(460)}>
          <QueryView query={plan} loading={<Skeleton className="h-72 rounded-card" />}>
            {({ compra: c }) => (
              <ul className="divide-y divide-line rounded-card bg-surface px-4 py-1 shadow-card">
                <Fila icon={UserRound} label="Cliente">
                  {cliente.data?.nombre ?? ' '}
                </Fila>
                <Fila icon={ReceiptText} label="Monto de la compra">
                  <Money value={c.total} moneda={c.moneda} className="text-[17px] font-bold" />
                </Fila>
                <Fila icon={CalendarRange} label="Modalidad">
                  {c.modalidad === 'EN_MESES' ? `${c.plazo} ${c.plazo === 1 ? 'mes' : 'meses'}` : 'Al corte'}
                </Fila>
                <Fila icon={CalendarDays} label="Fecha de compra">
                  {formatDate(c.fecha)}
                </Fila>
              </ul>
            )}
          </QueryView>
        </div>
      </main>

      <div className="exito-sube relative z-10 mt-6 space-y-2" style={d(560)}>
        {enMeses && (
          <ButtonLink to={`/negocio/compras/${compraId}/plan`} icon={ListOrdered}>
            Ver plan de pagos
          </ButtonLink>
        )}
        <ButtonLink to="/negocio" replace variant={enMeses ? 'secondary' : 'primary'}>
          Ir a inicio
        </ButtonLink>
      </div>
    </div>
  )
}
