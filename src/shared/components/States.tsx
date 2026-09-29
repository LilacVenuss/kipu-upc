import type { UseQueryResult } from '@tanstack/react-query'
import { CloudOff, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/Button'
import { SkeletonList } from '@/shared/ui/Skeleton'

export function EmptyState({ icon: Icon, title, action }: { icon: LucideIcon; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-surface-soft text-kipu-dark">
        <Icon className="size-7" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="font-semibold">{title}</p>
      {action && <div className="mt-5 w-full max-w-60">{action}</div>}
    </div>
  )
}

export function ErrorState({ onRetry, message = 'No se pudo cargar' }: { onRetry?: () => void; message?: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center" role="alert">
      <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger">
        <CloudOff className="size-7" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="font-semibold">{message}</p>
      {onRetry && (
        <div className="mt-5 w-full max-w-60">
          <Button variant="secondary" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      )}
    </div>
  )
}

/** Resuelve loading → error → contenido para una query. El vacío lo decide cada pantalla. */
export function QueryView<T>({ query, loading, children }: { query: UseQueryResult<T>; loading?: ReactNode; children: (data: T) => ReactNode }) {
  if (query.isPending) return <>{loading ?? <SkeletonList />}</>
  if (query.isError) return <ErrorState message={query.error.message || undefined} onRetry={() => query.refetch()} />
  return <>{children(query.data)}</>
}
