import { CalendarClock, LogOut, MapPin, Phone, Store } from 'lucide-react'
import { useLogout } from '@/app/useLogout'
import { useMiResumen } from '@/services/queries'
import { CreditMeter } from '@/shared/components/finance'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { Money } from '@/shared/components/Money'
import { QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { formatDate } from '@/shared/lib/format'
import { IconButton } from '@/shared/ui/Button'
import { Card, SectionTitle } from '@/shared/ui/Card'
import { Skeleton } from '@/shared/ui/Skeleton'

export default function MiCuentaPage() {
  const query = useMiResumen()
  const logout = useLogout()

  return (
    <ScreenLayout
      title="Mi cuenta"
      large
      actions={
        <>
          <KipuLogo className="h-7" />
          <IconButton icon={LogOut} label="Cerrar sesión" onClick={logout} />
        </>
      }
    >
      <QueryView
        query={query}
        loading={
          <div className="space-y-3">
            <Skeleton className="h-44 rounded-card" />
            <Skeleton className="h-32 rounded-card" />
          </div>
        }
      >
        {({ cliente: c, tienda, proximoPago }) => (
          <>
            <Card className="bg-kipu-dark text-white">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-kipu-mint">Deuda</span>
                <StatusChip estado={c.estado} />
              </div>
              <Money value={c.deuda} moneda={c.condiciones.moneda} size="xl" className="mt-2 block" />
              {proximoPago && (
                <div className="mt-5 flex items-center gap-2 text-sm text-kipu-mint">
                  <CalendarClock className="size-4.5" aria-hidden />
                  Próximo pago: <span className="font-semibold text-white">{formatDate(proximoPago)}</span>
                </div>
              )}
            </Card>

            <Card className="mt-3">
              <CreditMeter limite={c.condiciones.limiteCredito} disponible={c.creditoDisponible} usado={c.deuda} moneda={c.condiciones.moneda} />
            </Card>

            <SectionTitle>Tienda</SectionTitle>
            <Card className="space-y-3">
              <p className="flex items-center gap-3 font-semibold">
                <Store className="size-5 text-kipu-dark" aria-hidden />
                {tienda.nombre}
              </p>
              {tienda.direccion && (
                <p className="flex items-center gap-3 text-[15px] text-muted">
                  <MapPin className="size-5 shrink-0" aria-hidden />
                  {tienda.direccion}
                </p>
              )}
              {tienda.telefono && (
                <p className="flex items-center gap-3 text-[15px] text-muted">
                  <Phone className="size-5 shrink-0" aria-hidden />
                  <span className="num">{tienda.telefono}</span>
                </p>
              )}
            </Card>
          </>
        )}
      </QueryView>
    </ScreenLayout>
  )
}
