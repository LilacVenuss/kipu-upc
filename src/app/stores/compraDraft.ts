import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Cliente, ClienteInput, CompraItem, ItemCatalogo, ModalidadCredito, Simulacion } from '@/models'
import { mulMoney, sumMoney } from '@/shared/lib/decimal'
import { todayISO } from '@/shared/lib/format'

interface CompraDraftState {
  cliente: Cliente | null
  /** Cliente registrado desde la compra: no se guarda hasta "Registrar compra" */
  clienteNuevo: ClienteInput | null
  fecha: string
  items: CompraItem[]
  modalidad: ModalidadCredito | null
  plazoMeses: number | null
  simulacion: Simulacion | null
  setCliente: (cliente: Cliente) => void
  setClienteNuevo: (input: ClienteInput) => void
  setCantidad: (item: ItemCatalogo, cantidad: number) => void
  setModalidad: (modalidad: ModalidadCredito, plazoMeses: number | null) => void
  setSimulacion: (simulacion: Simulacion | null) => void
  reset: () => void
}

const initial = {
  cliente: null,
  clienteNuevo: null,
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
        set((s) => (s.cliente?.id === cliente.id && !s.clienteNuevo ? { cliente } : { ...initial, fecha: todayISO(), cliente })),
      // Vista local del cliente nuevo (sin deuda, todo el límite disponible); el servicio lo crea al registrar
      setClienteNuevo: (input) =>
        set({
          ...initial,
          fecha: todayISO(),
          clienteNuevo: input,
          cliente: {
            ...input,
            id: CLIENTE_NUEVO,
            nombre: `${input.nombres} ${input.apellidos}`,
            deuda: '0.00',
            creditoDisponible: input.condiciones.limiteCredito,
            estado: 'AL_DIA',
            cumplido: false,
          },
        }),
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

/** Id provisional del cliente nuevo mientras no se registra la compra */
export const CLIENTE_NUEVO = 'nuevo'

export function draftTotal(items: CompraItem[]) {
  return sumMoney(items.map((i) => i.subtotal))
}
