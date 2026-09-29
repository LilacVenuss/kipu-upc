import { Power } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { useActualizarTienda, useEstadoTienda, useTienda } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { applyApiError } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { ConfirmSheet } from '@/shared/ui/Sheet'
import { Skeleton } from '@/shared/ui/Skeleton'
import { toast } from '@/shared/ui/Toast'
import { TIENDA_FORM_ID, TiendaForm } from './TiendaForm'

export default function DetalleTiendaPage() {
  const { tiendaId = '' } = useParams()
  const query = useTienda(tiendaId)
  const actualizar = useActualizarTienda(tiendaId)
  const estado = useEstadoTienda(tiendaId)
  const [confirm, setConfirm] = useState(false)

  const tienda = query.data
  const activa = tienda?.estado === 'ACTIVA'

  return (
    <ScreenLayout
      title="Tienda"
      back="/sistema/tiendas"
      footer={
        <Button type="submit" form={TIENDA_FORM_ID} loading={actualizar.isPending} disabled={!tienda}>
          Guardar cambios
        </Button>
      }
    >
      <QueryView query={query} loading={<Skeleton className="h-28 rounded-card" />}>
        {(t) => (
          <>
            <Card className="flex items-center gap-4">
              <Avatar name={t.nombre} className="size-14 text-base" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{t.nombre}</p>
                <p className="text-sm text-muted">{t.rubro}</p>
              </div>
              <StatusChip estado={t.estado} />
            </Card>

            <TiendaForm
              key={t.id}
              modo="editar"
              inicial={t}
              onSubmit={async (r) => {
                await actualizar.mutateAsync(r)
                toast.success('Cambios guardados')
              }}
            />

            <div className="mt-8">
              <Button variant={activa ? 'danger' : 'secondary'} icon={Power} onClick={() => setConfirm(true)}>
                {activa ? 'Dar de baja' : 'Dar de alta'}
              </Button>
            </div>
          </>
        )}
      </QueryView>

      <ConfirmSheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={activa ? '¿Dar de baja la tienda?' : '¿Dar de alta la tienda?'}
        confirmLabel={activa ? 'Dar de baja' : 'Dar de alta'}
        tone={activa ? 'danger' : 'primary'}
        loading={estado.isPending}
        onConfirm={async () => {
          try {
            await estado.mutateAsync(activa ? 'INACTIVA' : 'ACTIVA')
            toast.success(activa ? 'Tienda dada de baja' : 'Tienda dada de alta')
            setConfirm(false)
          } catch (e) {
            applyApiError(e)
          }
        }}
      >
        {activa && <p className="text-muted">Sus usuarios no podrán ingresar.</p>}
      </ConfirmSheet>
    </ScreenLayout>
  )
}
