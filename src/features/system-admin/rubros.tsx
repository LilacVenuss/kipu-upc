import { Apple, Beef, Croissant, Drumstick, Fish, Package, Scissors, ShoppingBasket, Sparkles, Store, Wine, type LucideIcon } from 'lucide-react'

const ICONO_RUBRO: Record<string, LucideIcon> = {
  Supermercado: ShoppingBasket,
  Frutería: Apple,
  Carnicería: Beef,
  Pollería: Drumstick,
  Pescadería: Fish,
  Panadería: Croissant,
  Bazar: Package,
  Licorería: Wine,
  Peluquería: Scissors,
  Spa: Sparkles,
}

/** Icono del rubro de una tienda (Store si no tiene uno propio). */
export function RubroIcon({ rubro, className = 'size-4 shrink-0' }: { rubro: string; className?: string }) {
  const Icono = ICONO_RUBRO[rubro] ?? Store
  return <Icono className={className} strokeWidth={1.75} aria-hidden />
}
