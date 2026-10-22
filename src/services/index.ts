import type { Api } from './contracts'
import { mockApi } from './mock'

const mode = import.meta.env.VITE_API_MODE ?? 'mock'

// Supabase se carga solo si se usa: en modo mock (y en las pruebas) no hace falta su configuración
async function resolveApi(): Promise<Api> {
  if (mode === 'mock') return mockApi
  if (mode === 'supabase') return (await import('./supabase')).supabaseApi
  throw new Error(`VITE_API_MODE="${mode}" no existe (usa mock o supabase)`)
}

export const api: Api = await resolveApi()
