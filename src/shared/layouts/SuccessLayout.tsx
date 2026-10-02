import { Check } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { AppBar } from './AppBar'

/** Confirmación de operación (compra/pago registrado). */
export function SuccessLayout({ title, children, actions }: { title: string; children: ReactNode; actions: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Kipu`
  }, [title])

  return (
    <div className="flex min-h-dvh flex-col px-4 pt-[env(safe-area-inset-top)] pb-[max(16px,env(safe-area-inset-bottom))]">
      <AppBar />
      <main className="flex flex-1 flex-col items-center">
        <div className="relative mt-8 mb-6">
          <span className="absolute inset-0 animate-ping rounded-full bg-kipu-mint/60 [animation-iteration-count:1] motion-reduce:hidden" aria-hidden />
          <span className="relative flex size-20 items-center justify-center rounded-full bg-primary text-on-primary transition-transform duration-500 ease-[var(--ease-out-strong)] starting:scale-90">
            <Check className="size-10" strokeWidth={2.75} aria-hidden />
          </span>
        </div>
        <h1 className="mb-6 text-center text-2xl font-bold tracking-tight" tabIndex={-1} ref={(el) => el?.focus()}>
          {title}
        </h1>
        <div className="w-full">{children}</div>
      </main>
      <div className="mt-8 space-y-2">{actions}</div>
    </div>
  )
}
