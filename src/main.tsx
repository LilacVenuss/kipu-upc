import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { router } from '@/app/router'
import { useSessionStore } from '@/app/stores/session'
import { ApiError } from '@/models'
import { Toaster } from '@/shared/ui/Toast'
import '@/styles/index.css'

/** Sesión expirada en cualquier servicio: limpiar y volver al login. */
function onError(error: Error) {
  if (error instanceof ApiError && error.code === 'NO_AUTORIZADO') {
    useSessionStore.getState().clear()
    void router.navigate('/login', { replace: true })
  }
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => !(error instanceof ApiError) && count < 2,
      refetchOnWindowFocus: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <div className="relative mx-auto min-h-dvh max-w-[480px] bg-bg md:shadow-[0_0_0_1px_rgb(23_33_28/0.06)]">
        <RouterProvider router={router} />
      </div>
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
)
