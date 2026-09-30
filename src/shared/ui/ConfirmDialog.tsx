import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from './Button'

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  icon?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  loading?: boolean
  /** 'danger' para acciones destructivas */
  tone?: 'primary' | 'danger'
}

/**
 * Ventana emergente centrada sobre <dialog> nativo: foco atrapado, Esc cierra y el foco vuelve al disparador.
 * Entrada desde scale(0.95) + opacidad (estilos .dialog en styles/index.css).
 */
export function ConfirmDialog({ open, onClose, onConfirm, title, icon, confirmLabel = 'Sí', cancelLabel = 'No', loading, tone = 'primary' }: ConfirmDialogProps) {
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
      className="dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="rounded-[28px] bg-surface p-6 text-center shadow-sheet">
        {icon && (
          <div
            className={cn(
              'mx-auto mb-4 flex size-14 items-center justify-center rounded-full',
              tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-kipu-mint-50 text-kipu-dark',
            )}
          >
            {icon}
          </div>
        )}
        <h2 id={titleId} className="text-lg leading-snug font-bold text-kipu-dark">
          {title}
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose} disabled={loading} autoFocus>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}

interface NoticeDialogProps {
  open: boolean
  /** Se llama al tocar el botón, con Esc o al tocar fuera */
  onClose: () => void
  title: string
  message: string
  icon?: ReactNode
  actionLabel?: string
}

/** Aviso con una sola acción (p. ej. confirmación de envío). */
export function NoticeDialog({ open, onClose, title, message, icon, actionLabel = 'Entendido' }: NoticeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const messageId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="rounded-[28px] bg-surface p-6 text-center shadow-sheet">
        {icon && <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-kipu-mint-50 text-primary-strong">{icon}</div>}
        <h2 id={titleId} className="text-xl leading-snug font-bold text-kipu-dark">
          {title}
        </h2>
        <p id={messageId} className="mt-2 text-[15px] leading-relaxed text-muted">
          {message}
        </p>
        <Button className="mt-6" onClick={onClose} autoFocus>
          {actionLabel}
        </Button>
      </div>
    </dialog>
  )
}
