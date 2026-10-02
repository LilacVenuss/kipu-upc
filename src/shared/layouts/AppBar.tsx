import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { useLogout } from '@/app/useLogout'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { cn } from '@/shared/lib/cn'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'

/**
 * Encabezado común de las pantallas con sesión: logo (va al inicio) y cerrar sesión con confirmación.
 * `transparente`: sin fondo ni borde, para pantallas con ilustración de fondo (inicio del Admin Sistema).
 */
export function AppBar({ transparente = false }: { transparente?: boolean }) {
  const rol = useSessionStore((s) => s.sesion?.rol)
  const logout = useLogout()
  const [confirmar, setConfirmar] = useState(false)
  const [saliendo, setSaliendo] = useState(false)

  return (
    <>
      <div className={cn('relative z-20 -mx-4 flex h-16 items-center justify-between px-4', !transparente && 'border-b border-kipu-mint/70 bg-kipu-mint-50')}>
        <Link to={rol ? homeFor(rol) : '/'} aria-label="Ir al inicio" className="pressable -ml-1 flex h-11 items-center rounded-xl px-1">
          <KipuLogo className="h-8" />
        </Link>
        <button
          type="button"
          onClick={() => setConfirmar(true)}
          className={cn(
            'pressable -mr-1 inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-kipu-dark ring-1 ring-kipu-mint ring-inset transition-[background-color,box-shadow,color] duration-200 hover:bg-primary hover:text-on-primary hover:shadow-[0_0_0_4px_rgb(22_224_133/0.25),0_6px_16px_rgb(22_224_133/0.35)] hover:ring-primary',
            transparente && 'bg-white/70 backdrop-blur-md',
          )}
        >
          <LogOut className="size-4.5" strokeWidth={2} aria-hidden />
          Cerrar sesión
        </button>
      </div>

      <ConfirmDialog
        open={confirmar}
        onClose={() => setConfirmar(false)}
        title="¿Seguro que quieres cerrar sesión?"
        confirmLabel="Cerrar sesión"
        icon={<LogOut className="size-6" strokeWidth={2} aria-hidden />}
        loading={saliendo}
        onConfirm={async () => {
          setSaliendo(true)
          await logout()
        }}
      />
    </>
  )
}
