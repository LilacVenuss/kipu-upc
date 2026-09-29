import type { TipoItem } from '@/models'

export interface CatalogoFiltro {
  tipo: TipoItem
  q?: string
  /** Solo ítems activos (para registrar compras) */
  soloActivos?: boolean
}
