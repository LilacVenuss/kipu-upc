import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Rol, Sesion } from '@/models'

interface SessionState {
  sesion: Sesion | null
  /** true tras cerrar sesión: las rutas protegidas redirigen al inicio de la app, no al login */
  salida: boolean
  setSesion: (sesion: Sesion) => void
  clear: () => void
}

// Persistencia temporal en sessionStorage; la definitiva se decide con backend.
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      sesion: null,
      salida: false,
      setSesion: (sesion) => set({ sesion, salida: false }),
      clear: () => set({ sesion: null, salida: true }),
    }),
    { name: 'kipu-sesion', storage: createJSONStorage(() => sessionStorage) },
  ),
)

export const getSesion = () => useSessionStore.getState().sesion

export function homeFor(rol: Rol): string {
  switch (rol) {
    case 'ADMIN_SISTEMA':
      return '/sistema/tiendas'
    case 'ADMIN_NEGOCIO':
      return '/negocio'
    case 'CLIENTE':
      return '/cliente'
  }
}
