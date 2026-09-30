import { useEffect } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { homeFor, useSessionStore } from '@/app/stores/session'

/** Pantalla de bienvenida con el logo. Un toque lleva al login. */
export default function SplashPage() {
  const sesion = useSessionStore((s) => s.sesion)
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Kipu'
  }, [])

  if (sesion) return <Navigate to={homeFor(sesion.rol)} replace />

  return (
    <button
      type="button"
      onClick={() => navigate('/bienvenida')}
      aria-label="Kipu. Toca para continuar"
      className="relative flex min-h-dvh w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-bg px-8"
    >
      {/* Halo suave detrás del logo */}
      <span className="absolute top-1/2 left-1/2 size-80 -translate-x-1/2 -translate-y-[58%] rounded-full bg-kipu-mint-50" aria-hidden />

      <img
        src="/kipu-logo.svg"
        alt=""
        width={670}
        height={830}
        className="relative w-52 transition-[opacity,transform] duration-700 ease-[var(--ease-out-strong)] starting:translate-y-3 starting:scale-95 starting:opacity-0"
      />

      <span className="absolute bottom-[max(40px,env(safe-area-inset-bottom))] text-sm font-semibold text-muted transition-opacity delay-500 duration-700 starting:opacity-0">
        Toca para continuar
      </span>
    </button>
  )
}
