import { CalendarClock, CalendarRange } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { draftTotal, useCompraDraft } from '@/app/stores/compraDraft'
import type { ModalidadCredito } from '@/models'
import { useCatalogo } from '@/services/queries'
import { DataList, DataRow } from '@/shared/components/finance'
import { Money } from '@/shared/components/Money'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { cn } from '@/shared/lib/cn'
import { formatDate } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { Card, SectionTitle } from '@/shared/ui/Card'
import { ChoiceCard } from '@/shared/ui/inputs'
import { CancelarCompra, CompraStepper } from './shared'

export default function CompraModalidadPage() {
  const draft = useCompraDraft()
  const navigate = useNavigate()
  const [modalidad, setModalidad] = useState<ModalidadCredito | null>(draft.modalidad)
  const [plazo, setPlazo] = useState<number | null>(draft.plazoMeses)
  // Modalidades permitidas por los ítems elegidos
  const productos = useCatalogo({ tipo: 'PRODUCTO', soloActivos: true })
  const servicios = useCatalogo({ tipo: 'SERVICIO', soloActivos: true })

  if (!draft.cliente) return <Navigate to="/negocio/compra/cliente" replace />
  if (draft.items.length === 0) return <Navigate to="/negocio/compra/items" replace />

  const k = draft.cliente.condiciones
  const catalogo = [...(productos.data ?? []), ...(servicios.data ?? [])]
  const permite = (m: ModalidadCredito) =>
    draft.items.every((it) => {
      const item = catalogo.find((c) => c.id === it.itemId)
      return !item || item.modalidades.includes(m)
    })
  const listo = modalidad === 'AL_CORTE' || (modalidad === 'EN_MESES' && plazo !== null)

  return (
    <ScreenLayout
      title="Modalidad"
      back="/negocio/compra/items"
      actions={<CancelarCompra />}
      header={<CompraStepper paso={2} />}
      footer={
        <Button
          disabled={!listo}
          onClick={() => {
            draft.setModalidad(modalidad!, modalidad === 'EN_MESES' ? plazo : null)
            navigate('/negocio/compra/simulacion')
          }}
        >
          Simular
        </Button>
      }
    >
      <Card className="flex items-center justify-between">
        <span className="font-semibold text-muted">Total</span>
        <Money value={draftTotal(draft.items)} moneda={k.moneda} size="lg" />
      </Card>

      <SectionTitle>Modalidad de crédito</SectionTitle>
      <div className="space-y-3" role="radiogroup" aria-label="Modalidad de crédito">
        <ChoiceCard
          checked={modalidad === 'AL_CORTE'}
          onSelect={() => setModalidad('AL_CORTE')}
          disabled={!permite('AL_CORTE')}
          title="Pago al corte"
          detail={permite('AL_CORTE') ? 'Un solo pago en la fecha de pago' : 'No disponible para estos ítems'}
          icon={<CalendarClock className="size-5.5" strokeWidth={1.75} aria-hidden />}
        />
        <ChoiceCard
          checked={modalidad === 'EN_MESES'}
          onSelect={() => setModalidad('EN_MESES')}
          disabled={!permite('EN_MESES')}
          title="Pago en meses"
          detail={permite('EN_MESES') ? `Hasta ${k.maxMeses} meses` : 'No disponible para estos ítems'}
          icon={<CalendarRange className="size-5.5" strokeWidth={1.75} aria-hidden />}
        />
      </div>

      {modalidad === 'EN_MESES' && (
        <>
          <SectionTitle>Plazo</SectionTitle>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Plazo en meses">
            {Array.from({ length: k.maxMeses }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={plazo === n}
                aria-label={`${n} ${n === 1 ? 'mes' : 'meses'}`}
                onClick={() => setPlazo(n)}
                className={cn(
                  'pressable num h-13 rounded-2xl text-lg font-bold ring-inset',
                  plazo === n ? 'bg-primary text-on-primary' : 'bg-surface text-text shadow-card ring-1 ring-line',
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}

      <SectionTitle>Fechas</SectionTitle>
      <Card className="py-2">
        <DataList>
          <DataRow label="Fecha de compra">{formatDate(draft.fecha)}</DataRow>
          <DataRow label="Fecha de corte" info="Día del mes en que cierra el ciclo del cliente.">
            Día {k.diaCorte}
          </DataRow>
          <DataRow label="Fecha de pago" info="Día del mes límite para pagar sin mora.">
            Día {k.diaPago}
          </DataRow>
        </DataList>
      </Card>
    </ScreenLayout>
  )
}
