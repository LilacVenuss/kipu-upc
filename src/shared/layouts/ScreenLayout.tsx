import { ArrowLeft } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { cn } from '@/shared/lib/cn'
import { IconButton } from '@/shared/ui/Button'

interface ScreenLayoutProps {
  title: string
  /** Ruta de respaldo para el botón atrás. Sin valor = pantalla raíz de tab. */
  back?: string
  actions?: ReactNode
  /** Contenido bajo el título (stepper, segmented, búsqueda) */
  header?: ReactNode
  /** Barra de acción fija inferior: una sola acción primaria */
  footer?: ReactNode
  /** Título grande en pantallas raíz */
  large?: boolean
  /** Elemento junto al título grande (p. ej. un contador) */
  titleAside?: ReactNode
  children: ReactNode
}

export function ScreenLayout({ title, back, actions, header, footer, large, titleAside, children }: ScreenLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const rol = useSessionStore((s) => s.sesion?.rol)

  useEffect(() => {
    document.title = `${title} · Kipu`
  }, [title])

  const goBack = () => {
    if (location.key !== 'default') navigate(-1)
    else if (back) navigate(back, { replace: true })
  }

  return (
    <div className="flex min-h-[calc(100dvh-var(--nav-h,0px))] flex-col">
      <header className="sticky top-0 z-40 bg-bg/92 px-4 pt-[max(8px,env(safe-area-inset-top))] backdrop-blur-md">
        {large ? (
          <>
            <div className="flex min-h-14 items-center gap-1">
              {/* Logo: vuelve al inicio del rol */}
              <Link to={rol ? homeFor(rol) : '/'} aria-label="Ir al inicio" className="pressable -ml-1 flex h-11 items-center rounded-xl px-1">
                <KipuLogo className="h-7" />
              </Link>
              {actions && <div className="-mr-1.5 ml-auto flex items-center gap-1">{actions}</div>}
            </div>
            <div className="flex items-center justify-between gap-3 px-1 pb-1">
              <h1 className="truncate text-[28px] font-extrabold tracking-tight text-kipu-dark">{title}</h1>
              {titleAside}
            </div>
          </>
        ) : (
          <div className="flex min-h-14 items-center gap-1">
            {back !== undefined && <IconButton icon={ArrowLeft} label="Volver" onClick={goBack} className="-ml-1.5" />}
            <h1 className="min-w-0 flex-1 truncate px-1 text-lg font-bold">{title}</h1>
            {actions && <div className="-mr-1.5 flex items-center gap-1">{actions}</div>}
          </div>
        )}
        {header && <div className="pt-1 pb-3">{header}</div>}
      </header>

      <main className={cn('flex-1 px-4 pt-2', footer ? 'pb-32' : 'pb-8')}>{children}</main>

      {footer && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] bg-surface px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-bar">
          {footer}
        </div>
      )}
    </div>
  )
}
