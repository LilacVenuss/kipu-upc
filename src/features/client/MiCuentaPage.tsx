import { CalendarClock, MapPin, Phone, Store } from 'lucide-react'
import { useEffect } from 'react'
import { useMiResumen } from '@/services/queries'
import { CreditMeter } from '@/shared/components/finance'
import { Money } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { AppBar } from '@/shared/layouts/AppBar'
import { formatDate } from '@/shared/lib/format'
import { ubicacion } from '@/shared/lib/ubicaciones'
import { Skeleton } from '@/shared/ui/Skeleton'

/* Fondo del rol Cliente: verde del login con morado (degradados radiales estáticos) */
const AURORA = [
  'radial-gradient(40% 30% at 0% 22%, rgb(196 181 253 / 0.55) 0%, rgb(196 181 253 / 0) 70%)',
  'radial-gradient(45% 32% at 100% 20%, rgb(221 214 254 / 0.8) 0%, rgb(221 214 254 / 0) 70%)',
  'radial-gradient(50% 30% at 70% 38%, rgb(22 224 133 / 0.18) 0%, rgb(22 224 133 / 0) 70%)',
  'radial-gradient(45% 28% at 20% 44%, rgb(219 243 231 / 0.9) 0%, rgb(219 243 231 / 0) 70%)',
  'radial-gradient(40% 25% at 100% 75%, rgb(22 224 133 / 0.12) 0%, rgb(22 224 133 / 0) 70%)',
  'linear-gradient(180deg, #F6F3FF 0%, #F7FBF9 60%, var(--color-bg) 100%)',
].join(', ')

const tarjeta = 'rounded-[24px] bg-white p-5 shadow-[0_10px_30px_rgb(6_78_59/0.07)]'

/** Inicio del Cliente: deuda y disponible en cada tienda que lo registró con su DNI (solo consulta). */
export default function MiCuentaPage() {
  const query = useMiResumen()

  useEffect(() => {
    document.title = 'Mi cuenta · Kipu'
  }, [])

  return (
    <div className="relative min-h-[calc(100dvh-var(--nav-h,0px))] overflow-x-clip">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ backgroundImage: AURORA }} />

      <div className="relative px-4 pt-[env(safe-area-inset-top)] pb-6">
        <AppBar transparente />

        {/* Título con el robot Kipu */}
        <div className="relative min-h-[168px] pb-4">
          <div className="relative z-10 max-w-[46%] pt-9">
            <h1 className="text-[38px] leading-none font-extrabold tracking-tight text-[#0F2A22]">
              Mi <span className="text-rol-cliente">cuenta</span>
            </h1>
            <span className="mt-3 block h-1.5 w-12 rounded-full bg-[#C4B5FD]" aria-hidden />
            <p className="mt-3 text-[15px] leading-snug text-text/80">Tu deuda en cada tienda.</p>
          </div>
          <img
            src="/cliente-robot.webp"
            alt=""
            width={602}
            height={449}
            className="pointer-events-none absolute top-0 -right-2 h-[166px] w-auto max-w-[64%] object-contain object-right-bottom select-none"
          />
        </div>

        <QueryView
          query={query}
          loading={
            <div className="relative z-10 space-y-3">
              <Skeleton className="h-40 rounded-[24px]" />
              <Skeleton className="h-32 rounded-[24px]" />
            </div>
          }
        >
          {({ cuentas }) =>
            cuentas.length === 0 ? (
              <div className={`${tarjeta} relative z-10`}>
                <EmptyState
                  icon={Store}
                  title="Aún no tienes deudas"
                  action={<p className="text-[15px] text-muted">Cuando una tienda te registre con tu DNI, verás aquí lo que le debes.</p>}
                />
              </div>
            ) : (
              <div className="relative z-10 space-y-6">
                {cuentas.map(({ cliente: c, tienda, proximoPago }) => (
                  <section key={c.id} aria-label={tienda.nombre} className="space-y-3">
                    {/* Deuda con esta tienda */}
                    <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0A6B45] to-[#064E3B] p-5 text-white shadow-[0_16px_36px_rgb(6_78_59/0.28)]">
                      <div aria-hidden className="absolute -right-10 -bottom-16 h-40 w-56 rounded-[50%] bg-[#16E085]/30 blur-md" />
                      <div className="relative flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2 text-[17px] font-semibold text-kipu-mint">
                          <Store className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
                          <span className="truncate">{tienda.nombre}</span>
                        </span>
                        <StatusChip estado={c.estado} />
                      </div>
                      <p className="relative mt-2 text-sm text-kipu-mint">Deuda</p>
                      <Money value={c.deuda} moneda={c.condiciones.moneda} size="xl" className="relative block text-[40px] leading-tight font-extrabold [font-variant-numeric:normal]" />
                      {proximoPago && (
                        <p className="relative mt-3 flex items-center gap-2 text-[15px] text-kipu-mint">
                          <CalendarClock className="size-5" strokeWidth={1.75} aria-hidden />
                          Próximo pago: <span className="font-semibold text-white">{formatDate(proximoPago)}</span>
                        </p>
                      )}
                    </div>

                    {/* Disponible y datos de la tienda */}
                    <div className={`${tarjeta} space-y-4`}>
                      <CreditMeter limite={c.condiciones.limiteCredito} disponible={c.creditoDisponible} usado={c.deuda} moneda={c.condiciones.moneda} />
                      {(tienda.direccion || tienda.distrito || tienda.ciudad || tienda.telefono) && (
                        <div className="space-y-1.5 border-t border-line pt-4">
                          {(tienda.direccion || tienda.distrito || tienda.ciudad) && (
                            <p className="flex items-center gap-2 text-[15px] text-muted">
                              <MapPin className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />
                              {ubicacion(tienda.direccion, tienda.distrito, tienda.ciudad)}
                            </p>
                          )}
                          {tienda.telefono && (
                            <p className="flex items-center gap-2 text-[15px] text-muted">
                              <Phone className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />
                              <span className="num">{tienda.telefono}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </section>
                ))}
              </div>
            )
          }
        </QueryView>
      </div>
    </div>
  )
}
