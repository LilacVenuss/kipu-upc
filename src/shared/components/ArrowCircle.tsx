import { ArrowRight } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

/** Indicador de navegación: círculo verde oscuro con flecha. */
export function ArrowCircle({ className }: { className?: string }) {
  return (
    <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full bg-kipu-dark text-white', className)} aria-hidden>
      <ArrowRight className="size-5" strokeWidth={2.25} />
    </span>
  )
}
