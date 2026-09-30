import { Navigate, Outlet, useLocation } from 'react-router'
import type { Rol } from '@/models'
import { homeFor, useSessionStore } from './stores/session'

export function RequireAuth() {
  const sesion = useSessionStore((s) => s.sesion)
  const salida = useSessionStore((s) => s.salida)
  const location = useLocation()
  if (!sesion) return salida ? <Navigate to="/login" replace /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Si el rol no coincide, redirige a la home de su propio rol. */
export function RequireRole({ rol }: { rol: Rol }) {
  const sesion = useSessionStore((s) => s.sesion)
  if (!sesion) return <Navigate to="/login" replace />
  if (sesion.rol !== rol) return <Navigate to={homeFor(sesion.rol)} replace />
  return <Outlet />
}

export function RedirectHome() {
  const sesion = useSessionStore((s) => s.sesion)
  return <Navigate to={sesion ? homeFor(sesion.rol) : '/login'} replace />
}
