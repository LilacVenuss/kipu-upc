import { Package, Scissors } from 'lucide-react'
import type { ItemCatalogo } from '@/models'
import { cn } from '@/shared/lib/cn'

export function ItemThumb({ item, className }: { item: Pick<ItemCatalogo, 'tipo' | 'imagenUrl'>; className?: string }) {
  const Icon = item.tipo === 'PRODUCTO' ? Package : Scissors
  return (
    <span className={cn('flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-surface-soft text-kipu-dark', className)} aria-hidden>
      {item.imagenUrl ? <img src={item.imagenUrl} alt="" className="size-full object-cover" /> : <Icon className="size-5.5" strokeWidth={1.75} />}
    </span>
  )
}
