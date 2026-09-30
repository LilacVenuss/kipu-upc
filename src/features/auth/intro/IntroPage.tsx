import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { cn } from '@/shared/lib/cn'
import { SCENES } from './scenes'

const DURACION_MS = 7000

/** Un momento del carrusel: imagen (si existe en /public/intro) o ilustración SVG de respaldo, y sus textos. */
const MOMENTOS = [
  {
    imagen: '/intro/escena-1.webp',
    badge: 'COMERCIO DE BARRIO',
    titulo: 'Cuentas claras para tu negocio y tu barrio',
    texto: 'Gestión sencilla de compras a crédito y estados de cuenta para comercios y vecinos',
  },
  {
    imagen: '/intro/escena-2.webp',
    badge: 'COMPRAS A CRÉDITO',
    titulo: 'Registra cada compra en segundos',
    texto: 'Productos y servicios con precio de crédito, sin superar el límite de cada cliente',
  },
  {
    imagen: '/intro/escena-3.webp',
    badge: 'PRODUCTOS Y SERVICIOS',
    titulo: 'Para bodegas, fruterías, peluquerías y más',
    texto: 'Cada tienda administra sus propios clientes, productos y servicios',
  },
  {
    imagen: '/intro/escena-4.webp',
    badge: 'ESTADO DE CUENTA',
    titulo: 'Tus clientes siempre saben cuánto deben',
    texto: 'Plan de pagos, intereses y mora en un solo lugar, siempre al día',
  },
]

/** Bienvenida inmersiva: carrusel 3D a pantalla completa y card flotante. Toda la pantalla lleva al login. */
export default function IntroPage() {
  const sesion = useSessionStore((s) => s.sesion)
  const navigate = useNavigate()
  const [activa, setActiva] = useState(0)
  const [oculta, setOculta] = useState(false)
  // Imágenes que no existen todavía: se usa la ilustración SVG
  const [sinImagen, setSinImagen] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    document.title = 'Bienvenida · Kipu'
    // Pausar el carrusel cuando la pestaña no está visible
    const onVis = () => setOculta(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  if (sesion) return <Navigate to={homeFor(sesion.rol)} replace />

  const siguiente = () => setActiva((a) => (a + 1) % MOMENTOS.length)
  const m = MOMENTOS[activa]!

  return (
    <button
      type="button"
      onClick={() => navigate('/login')}
      aria-label={`Kipu. ${m.titulo}. Toca para ingresar`}
      className="relative block h-dvh w-full cursor-pointer overflow-hidden bg-bg text-left"
    >
      {/* Carrusel de escenas (full bleed) */}
      {MOMENTOS.map((mo, n) => {
        const Scene = SCENES[n]!
        return (
        <div
          key={n}
          aria-hidden
          className={cn('absolute inset-0 transition-opacity duration-900 ease-out', n === activa ? 'opacity-100' : 'opacity-0')}
        >
          <div
            key={n === activa ? `on-${activa}` : 'off'}
            className="intro-zoom absolute inset-0 origin-[50%_35%]"
            style={n === activa ? { animation: `intro-zoom ${DURACION_MS}ms ease-out both` } : undefined}
          >
            {sinImagen.has(n) ? (
              <Scene />
            ) : (
              <img
                src={mo.imagen}
                alt=""
                className="absolute inset-0 size-full object-cover object-center"
                onError={() => setSinImagen((prev) => new Set(prev).add(n))}
              />
            )}
          </div>
        </div>
        )
      })}

      {/* Logo */}
      <span className="absolute inset-x-0 top-[max(48px,env(safe-area-inset-top))] flex justify-center">
        {/* Contorno blanco: cuatro sombras sin desenfoque alrededor del logo */}
        <KipuLogo className="h-[84px] [filter:drop-shadow(2px_0_0_#fff)_drop-shadow(-2px_0_0_#fff)_drop-shadow(0_2px_0_#fff)_drop-shadow(0_-2px_0_#fff)]" />
      </span>

      {/* Card flotante */}
      <span className="absolute inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] block rounded-[28px] bg-white/78 px-5 py-[18px] shadow-[0_12px_40px_rgb(6_78_59/0.14)] ring-1 ring-white/70 backdrop-blur-xl">
        {/* Textos: todos apilados en la misma celda para que la card no cambie de alto */}
        <span className="grid" aria-live="polite">
          {MOMENTOS.map((mo, n) => (
            <span
              key={n}
              aria-hidden={n !== activa}
              className={cn(
                'col-start-1 row-start-1 block transition-[opacity,transform] duration-500 ease-[var(--ease-out-strong)]',
                n === activa ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1.5 opacity-0',
              )}
            >
              <span className="inline-flex h-6 items-center rounded-full bg-kipu-mint px-3 text-[11px] font-bold tracking-[0.08em] text-kipu-dark">
                {mo.badge}
              </span>
              <span className="mt-2 block text-[26px] leading-[1.15] font-extrabold tracking-tight text-kipu-dark">{mo.titulo}</span>
              <span className="mt-1.5 block text-[15px] leading-snug text-muted">{mo.texto}</span>
            </span>
          ))}
        </span>

        {/* Indicadores de progreso */}
        <span className="mt-4 flex gap-1.5" aria-hidden>
          {MOMENTOS.map((_, n) => (
            <span key={n} className="h-1 flex-1 overflow-hidden rounded-full bg-kipu-dark/12">
              <span
                key={n === activa ? `p-${activa}` : `s-${n}`}
                className="intro-progress block h-full origin-left rounded-full bg-primary-strong"
                style={
                  n === activa
                    ? { animation: `intro-progress ${DURACION_MS}ms linear both`, animationPlayState: oculta ? 'paused' : 'running' }
                    : { transform: n < activa ? 'scaleX(1)' : 'scaleX(0)' }
                }
                onAnimationEnd={n === activa ? siguiente : undefined}
              />
            </span>
          ))}
        </span>

        {/* Acción */}
        <span className="pressable mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[15px] font-semibold text-on-primary shadow-[0_6px_16px_rgb(22_224_133/0.3)]">
          Toca en cualquier parte para ingresar
          <ArrowRight className="size-4.5 shrink-0" strokeWidth={2.25} aria-hidden />
        </span>
      </span>
    </button>
  )
}
