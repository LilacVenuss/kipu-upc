import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { ButtonLink } from '@/shared/ui/Button'
import { cn } from '@/shared/lib/cn'
import { SCENES } from './scenes'

/** Cada cuánto cambia la imagen de fondo. Los textos cambian al tocar la card. */
const DURACION_MS = 5000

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

/**
 * Bienvenida inmersiva: imágenes a pantalla completa que rotan solas cada 5 s,
 * card de mensajes que avanza con cada toque y botones para iniciar sesión o registrarse.
 */
export default function IntroPage() {
  const sesion = useSessionStore((s) => s.sesion)
  const [imagen, setImagen] = useState(0)
  const [mensaje, setMensaje] = useState(0)
  // Imágenes que no existen todavía: se usa la ilustración SVG
  const [sinImagen, setSinImagen] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    document.title = 'Bienvenida · Kipu'
  }, [])

  // Rotación de fondo; se pausa si la pestaña no está visible
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setImagen((i) => (i + 1) % MOMENTOS.length)
    }, DURACION_MS)
    return () => window.clearInterval(id)
  }, [])

  if (sesion) return <Navigate to={homeFor(sesion.rol)} replace />

  const m = MOMENTOS[mensaje]!

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-bg">
      {/* Fondo: imágenes a pantalla completa */}
      {MOMENTOS.map((mo, n) => {
        const Scene = SCENES[n]!
        return (
          <div
            key={n}
            aria-hidden
            className={cn('absolute inset-0 transition-opacity duration-900 ease-out', n === imagen ? 'opacity-100' : 'opacity-0')}
          >
            <div
              key={n === imagen ? `on-${imagen}` : 'off'}
              className="intro-zoom absolute inset-0 origin-[50%_35%]"
              style={n === imagen ? { animation: `intro-zoom ${DURACION_MS}ms ease-out both` } : undefined}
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

      <div className="absolute inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] space-y-3">
        {/* Card de mensajes: cada toque muestra el siguiente */}
        <button
          type="button"
          onClick={() => setMensaje((i) => (i + 1) % MOMENTOS.length)}
          aria-label={`${m.titulo}. ${m.texto}. Toca para ver el siguiente mensaje`}
          className="pressable block w-full cursor-pointer rounded-[28px] bg-white/78 px-5 py-[18px] text-left shadow-[0_12px_40px_rgb(6_78_59/0.14)] ring-1 ring-white/70 backdrop-blur-xl"
        >
          {/* Textos apilados en la misma celda para que la card no cambie de alto */}
          <span className="grid" aria-hidden>
            {MOMENTOS.map((mo, n) => (
              <span
                key={n}
                className={cn(
                  'col-start-1 row-start-1 block transition-[opacity,transform] duration-300 ease-[var(--ease-out-strong)]',
                  n === mensaje ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1.5 opacity-0',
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

          {/* Indicadores: qué mensaje se está viendo */}
          <span className="mt-4 flex gap-1.5" aria-hidden>
            {MOMENTOS.map((_, n) => (
              <span
                key={n}
                className={cn('h-1 flex-1 rounded-full transition-colors duration-300', n <= mensaje ? 'bg-primary-strong' : 'bg-kipu-dark/12')}
              />
            ))}
          </span>
        </button>

        {/* Acciones */}
        <div className="grid grid-cols-2 gap-3">
          <ButtonLink to="/login" size="sm" className="h-12 text-[15px]">
            Iniciar sesión
          </ButtonLink>
          <ButtonLink to="/registro" variant="secondary" size="sm" className="h-12 bg-white/85 text-[15px] ring-white/70 backdrop-blur-xl">
            Registrarme
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}
