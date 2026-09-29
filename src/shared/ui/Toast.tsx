import { CircleAlert, CircleCheck } from 'lucide-react'
import { create } from 'zustand'
import { cn } from '@/shared/lib/cn'

interface ToastItem {
  id: number
  message: string
  tone: 'success' | 'error'
}

interface ToastState {
  items: ToastItem[]
  push: (message: string, tone?: ToastItem['tone']) => void
  dismiss: (id: number) => void
}

let seq = 0

const useToastStore = create<ToastState>((set, get) => ({
  items: [],
  push: (message, tone = 'success') => {
    const id = ++seq
    set((s) => ({ items: [...s.items.slice(-2), { id, message, tone }] }))
    setTimeout(() => get().dismiss(id), 3200)
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}))

export const toast = {
  success: (m: string) => useToastStore.getState().push(m, 'success'),
  error: (m: string) => useToastStore.getState().push(m, 'error'),
}

/** Región viva para confirmaciones y errores de envío. */
export function Toaster() {
  const items = useToastStore((s) => s.items)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(12px,env(safe-area-inset-top))] z-60 mx-auto flex max-w-[480px] flex-col items-center gap-2 px-4"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold shadow-card transition-[opacity,transform] duration-300 ease-[var(--ease-out-strong)] starting:-translate-y-3 starting:opacity-0',
            t.tone === 'success' ? 'bg-kipu-dark text-white' : 'bg-danger text-white',
          )}
        >
          {t.tone === 'success' ? <CircleCheck className="size-5 shrink-0 text-kipu-emerald" aria-hidden /> : <CircleAlert className="size-5 shrink-0" aria-hidden />}
          {t.message}
        </div>
      ))}
    </div>
  )
}
