/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_MODE?: 'mock' | 'supabase'
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** Site key de Cloudflare Turnstile (pública); sin ella se usa la de prueba, que siempre pasa */
  readonly VITE_TURNSTILE_SITE_KEY?: string
}
