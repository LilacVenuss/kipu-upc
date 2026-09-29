import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Cliente, CompraItem, ItemCatalogo, ModalidadCredito, Simulacion } from '@/models'
import { mulMoney, sumMoney } from '@/shared/lib/decimal'
import { todayISO } from '@/shared/lib/format'

interface CompraDraftState {
  cliente: Cliente | null
  fecha: string
  items: CompraItem[]
  modalidad: ModalidadCredito | null
  plazoMeses: number | null
  simulacion: Simulacion | null
  setCliente: (cliente: Cliente) => void
  setCantidad: (item: ItemCatalogo, cantidad: number) => void
  setModalidad: (modalidad: ModalidadCredito, plazoMeses: number | null) => void
  setSimulacion: (simulacion: Simulacion | null) => void
  reset: () => void
}

const initial = {
  cliente: null,
  fecha: todayISO(),
  items: [],
  modalidad: null,
  plazoMeses: null,
  simulacion: null,
}

export const useCompraDraft = create<CompraDraftState>()(
  persist(
    (set) => ({
      ...initial,
      setCliente: (cliente) =>
        set((s) => (s.cliente?.id === cliente.id ? { cliente } : { ...initial, fecha: todayISO(), cliente })),
      setCantidad: (item, cantidad) =>
        set((s) => {
          const linea: CompraItem = {
            itemId: item.id,
            nombre: item.nombre,
            tipo: item.tipo,
            cantidad,
            precioCredito: item.precioCredito,
            subtotal: mulMoney(item.precioCredito, cantidad),
          }
          const existe = s.items.some((i) => i.itemId === item.id)
          const items =
            cantidad <= 0
              ? s.items.filter((i) => i.itemId !== item.id)
              : existe
                ? s.items.map((i) => (i.itemId === item.id ? linea : i))
                : [...s.items, linea]
          return { items, modalidad: null, plazoMeses: null, simulacion: null }
        }),
      setModalidad: (modalidad, plazoMeses) => set({ modalidad, plazoMeses, simulacion: null }),
      setSimulacion: (simulacion) => set({ simulacion }),
      reset: () => set({ ...initial, fecha: todayISO() }),
    }),
    { name: 'kipu-compra', storage: createJSONStorage(() => sessionStorage) },
  ),
)

export function draftTotal(items: CompraItem[]) {
  return sumMoney(items.map((i) => i.subtotal))
}
