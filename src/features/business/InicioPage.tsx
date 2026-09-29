import { CircleAlert, ReceiptText, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useSessionStore } from '@/app/stores/session'
import { useResumenNegocio } from '@/services/queries'
import { StatCard } from '@/shared/components/finance'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { ButtonLink } from '@/shared/ui/Button'
import { Skeleton } from '@/shared/ui/Skeleton'

export default function InicioPage() {
  const nombre = useSessionStore((s) => s.sesion?.nombre ?? '')
  const query = useResumenNegocio()

  return (
    <ScreenLayout title="Inicio" large actions={<KipuLogo className="h-7" />}>
      <p className="-mt-1 mb-5 px-1 text-muted">{nombre}</p>
      <QueryView
        query={query}
        loading={
          <div className="space-y-3">
            <Skeleton className="h-36 rounded-card" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-28 rounded-card" />
              <Skeleton className="h-28 rounded-card" />
            </div>
          </div>
        }
      >
        {(r) => (
          <div className="space-y-3">
            <Link to="/negocio/cobros" className="pressable block rounded-card">
              <StatCard label="Por cobrar" tone="hero" icon={<ReceiptText className="size-4.5" aria-hidden />}>
                <Money value={r.porCobrar} moneda={r.moneda} size="xl" className="text-white" />
                {/* Cuerdas decorativas */}
                <svg viewBox="0 0 300 24" className="mt-5 h-5 w-full" fill="none" aria-hidden>
                  <path d="M0 18 H300" stroke="#16E085" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="60" cy="18" r="4" fill="#A7F3D0" />
                  <circle cx="150" cy="18" r="4" fill="#00B86B" />
                  <circle cx="240" cy="18" r="4" fill="#16E085" />
                </svg>
              </StatCard>
            </Link>
            <div className="grid grid-cols-2 gap-3">
              <Link to="/negocio/cobros" className="pressable block h-full rounded-card">
                <StatCard label="En mora" icon={<CircleAlert className="size-4.5 text-danger" aria-hidden />}>
                  <span className="num text-[28px] font-bold">{r.clientesEnMora}</span>
                  <span className="ml-1.5 text-sm text-muted">clientes</span>
                </StatCard>
              </Link>
              <StatCard label="Hoy" icon={<ShoppingBag className="size-4.5 text-primary-strong" aria-hidden />}>
                <span className="num text-[28px] font-bold">{r.comprasHoy}</span>
                <span className="ml-1.5 text-sm text-muted">compras</span>
              </StatCard>
            </div>
          </div>
        )}
      </QueryView>

      <div className="mt-6">
        <ButtonLink to="/negocio/compra/cliente" icon={ShoppingBag}>
          Registrar compra
        </ButtonLink>
      </div>
    </ScreenLayout>
  )
}
