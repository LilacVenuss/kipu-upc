import { Info } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

/** Ayuda contextual (i): texto corto, se abre al tocar y se cierra con Esc o tocando fuera. */
export function InfoTip({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <span ref={ref} className="relative inline-flex align-middle">
      <button
        type="button"
        aria-label={`Ayuda: ${label}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="-m-3 inline-flex size-11 items-center justify-center rounded-full text-muted hover:text-kipu-dark"
      >
        <Info className="size-4" strokeWidth={2} aria-hidden />
      </button>
      {open && (
        <span
          id={id}
          role="note"
          className="absolute top-7 left-1/2 z-30 w-56 -translate-x-1/2 rounded-2xl bg-kipu-dark px-3.5 py-2.5 text-[13px] leading-snug font-medium text-white shadow-card"
        >
          {text}
        </span>
      )}
    </span>
  )
}
