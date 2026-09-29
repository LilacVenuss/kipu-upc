import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

/**
 * Bottom sheet sobre <dialog> nativo: foco atrapado, Esc cierra y el foco vuelve al disparador.
 * Animación de entrada/salida en CSS (.sheet en styles/index.css).
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // Tocar el fondo cierra
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="rounded-t-[28px] bg-surface px-5 pt-2 pb-[max(20px,env(safe-area-inset-bottom))] shadow-sheet">
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

interface ConfirmSheetProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  children?: ReactNode
  confirmLabel: string
  loading?: boolean
  tone?: 'primary' | 'danger'
}

export function ConfirmSheet({ open, onClose, onConfirm, title, children, confirmLabel, loading, tone = 'primary' }: ConfirmSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {children && <div className="mb-5">{children}</div>}
      <div className="space-y-2">
        <Button variant={tone} loading={loading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
      </div>
    </Sheet>
  )
}
