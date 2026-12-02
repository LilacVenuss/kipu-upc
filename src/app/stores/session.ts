import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Rol, Sesion } from '@/models'

interface SessionState {
  sesion: Sesion | null
  /** true tras cerrar sesión: se va al login sin recordar la ruta anterior */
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

/** A dónde ir tras ingresar: la ruta que pidió antes del login si es de su rol; si no, el inicio del rol. */
export function destinoTrasIngreso(rol: Rol, from?: string) {
  return from && from.startsWith(homeFor(rol).split('/').slice(0, 2).join('/')) ? from : homeFor(rol)
}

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
