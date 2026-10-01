import { Check } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { AppBar } from './AppBar'

/**
 * Confirmación de operación (compra/pago registrado).
 * `hero` reemplaza el check por una animación propia; título, detalle y acciones entran después de ella.
 */
export function SuccessLayout({ title, children, actions, hero }: { title: string; children: ReactNode; actions: ReactNode; hero?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Kipu`
  }, [title])

  return (
    <div className="flex min-h-dvh flex-col px-4 pt-[env(safe-area-inset-top)] pb-[max(16px,env(safe-area-inset-bottom))]">
      <AppBar />
      <main className="flex flex-1 flex-col items-center">
        {hero ?? (
          <div className="relative mt-8 mb-6">
            <span className="absolute inset-0 animate-ping rounded-full bg-kipu-mint/60 [animation-iteration-count:1] motion-reduce:hidden" aria-hidden />
            <span className="relative flex size-20 items-center justify-center rounded-full bg-primary text-on-primary transition-transform duration-500 ease-[var(--ease-out-strong)] starting:scale-90">
              <Check className="size-10" strokeWidth={2.75} aria-hidden />
            </span>
          </div>
        )}
        <h1
          className={cn('mb-6 text-center text-2xl font-bold tracking-tight text-balance focus:outline-none', hero && 'exito-sube text-[28px] leading-tight text-[#0F2A22]')}
          style={hero ? ({ '--d': '1650ms' } as React.CSSProperties) : undefined}
          tabIndex={-1}
          ref={(el) => el?.focus()}
        >
          {title}
        </h1>
        <div className={cn('w-full', hero && 'exito-sube')} style={hero ? ({ '--d': '1850ms' } as React.CSSProperties) : undefined}>
          {children}
        </div>
      </main>
      <div className={cn('mt-8 space-y-2', hero && 'exito-sube')} style={hero ? ({ '--d': '1950ms' } as React.CSSProperties) : undefined}>
        {actions}
      </div>
    </div>
  )
}
