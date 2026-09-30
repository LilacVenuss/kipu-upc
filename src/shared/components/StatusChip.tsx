import { Ban, CircleAlert, CircleCheck, Clock, PackageX, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { EstadoCliente, EstadoCompra, EstadoCuota, EstadoItem, EstadoTienda } from '@/models'
import { Chip, type ChipTone } from '@/shared/ui/Chip'

type Estado = EstadoTienda | EstadoItem | EstadoCliente | EstadoCompra | EstadoCuota | 'SIN_STOCK' | 'POCO_STOCK'

/** Único mapeo de estado de dominio → tono, icono y texto. Nunca solo color. */
const map: Record<Estado, { tone: ChipTone; label: string; icon?: LucideIcon }> = {
  ACTIVA: { tone: 'success', label: 'Activa', icon: CircleCheck },
  INACTIVA: { tone: 'neutral', label: 'Inactiva', icon: Ban },
  ACTIVO: { tone: 'success', label: 'Activo', icon: CircleCheck },
  INACTIVO: { tone: 'neutral', label: 'Inactivo', icon: Ban },
  SIN_STOCK: { tone: 'red', label: 'Sin stock', icon: PackageX },
  POCO_STOCK: { tone: 'orange', label: 'Poco stock', icon: TriangleAlert },
  AL_DIA: { tone: 'success', label: 'Al día', icon: CircleCheck },
  CON_DEUDA: { tone: 'mint', label: 'Con deuda' },
  EN_MORA: { tone: 'danger', label: 'En mora', icon: CircleAlert },
  VIGENTE: { tone: 'mint', label: 'Vigente' },
  PAGADA: { tone: 'success', label: 'Pagada', icon: CircleCheck },
  PENDIENTE: { tone: 'neutral', label: 'Pendiente' },
  PROXIMA: { tone: 'warning', label: 'Próxima', icon: Clock },
  VENCIDA: { tone: 'danger', label: 'Vencida', icon: CircleAlert },
}

export function StatusChip({ estado }: { estado: Estado }) {
  const m = map[estado]
  return (
    <Chip tone={m.tone} icon={m.icon}>
      {m.label}
    </Chip>
  )
}
