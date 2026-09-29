import { Ellipsis, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useMatches, useNavigate } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { Sheet } from '@/shared/ui/Sheet'

export interface NavTab {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export interface MoreOption {
  label: string
  icon: LucideIcon
  onSelect: (navigate: ReturnType<typeof useNavigate>) => void
  tone?: 'danger'
}

export interface RouteHandle {
  hideNav?: boolean
}

const tabClass = 'pressable flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold'

/** Layout por rol: contenido + bottom nav (≤5 opciones). Se oculta en formularios, compra y pago. */
export function RoleShell({ tabs, more }: { tabs: NavTab[]; more?: MoreOption[] }) {
  const matches = useMatches()
  const hideNav = matches.some((m) => (m.handle as RouteHandle | undefined)?.hideNav)
  const [moreOpen, setMoreOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <>
      <div
        className={cn(!hideNav && 'pb-[calc(68px+env(safe-area-inset-bottom))]')}
        style={{ '--nav-h': hideNav ? '0px' : 'calc(68px + env(safe-area-inset-bottom))' } as React.CSSProperties}
      >
        <Outlet />
      </div>

      {!hideNav && (
        <nav
          aria-label="Navegación principal"
          className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] border-t border-line bg-surface/95 px-2 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] backdrop-blur-md"
        >
          <ul className="flex gap-1">
            {tabs.map((t) => (
              <li key={t.to} className="flex flex-1">
                <NavLink to={t.to} end={t.end} className={({ isActive }) => cn(tabClass, isActive ? 'text-kipu-dark' : 'text-muted')}>
                  {({ isActive }) => (
                    <>
                      <span className={cn('flex h-7 w-12 items-center justify-center rounded-full', isActive && 'bg-kipu-mint')}>
                        <t.icon className="size-5.5" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden />
                      </span>
                      {t.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
            {more && (
              <li className="flex flex-1">
                <button type="button" className={cn(tabClass, 'text-muted')} onClick={() => setMoreOpen(true)} aria-haspopup="dialog">
                  <span className="flex h-7 w-12 items-center justify-center rounded-full">
                    <Ellipsis className="size-5.5" strokeWidth={1.75} aria-hidden />
                  </span>
                  Más
                </button>
              </li>
            )}
          </ul>
        </nav>
      )}

      {more && (
        <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Más">
          <ul className="space-y-2">
            {more.map((o) => (
              <li key={o.label}>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false)
                    o.onSelect(navigate)
                  }}
                  className={cn(
                    'pressable flex h-14 w-full items-center gap-3 rounded-2xl px-4 text-left font-semibold',
                    o.tone === 'danger' ? 'text-danger' : 'bg-surface-soft text-kipu-dark',
                  )}
                >
                  <o.icon className="size-5" strokeWidth={1.75} aria-hidden />
                  {o.label}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  )
}
