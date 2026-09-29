import type { Api } from './contracts'
import { mockApi } from './mock'

const mode = import.meta.env.VITE_API_MODE ?? 'mock'

function resolveApi(): Api {
  if (mode === 'mock') return mockApi
  // La implementación HTTP se agrega en ./http cuando el backend defina sus endpoints.
  throw new Error(`VITE_API_MODE="${mode}" aún no tiene implementación`)
}

export const api: Api = resolveApi()
