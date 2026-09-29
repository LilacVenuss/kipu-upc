import { cn } from '@/shared/lib/cn'

/** Logo horizontal de Kipu (símbolo + nombre) para encabezados. */
export function KipuLogo({ className }: { className?: string }) {
  return <img src="/kipu-header.svg" alt="Kipu" width={1710} height={700} className={cn('h-8 w-auto', className)} />
}

/** Iniciales en círculo, para listas de personas y tiendas. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
  return (
    <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-full bg-kipu-mint-50 text-sm font-bold text-kipu-dark ring-1 ring-kipu-mint ring-inset', className)} aria-hidden>
      {initials}
    </span>
  )
}
