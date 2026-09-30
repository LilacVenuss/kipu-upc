import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAceptarPostulacion, useDenegarPostulacion, usePostulacion } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { applyApiError } from '@/shared/lib/forms'
import { formatDate } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { Card, SectionTitle } from '@/shared/ui/Card'
import { ConfirmSheet } from '@/shared/ui/Sheet'
import { Skeleton } from '@/shared/ui/Skeleton'
import { toast } from '@/shared/ui/Toast'
import { RubroIcon } from './rubros'

/** Lista de datos etiqueta → valor. */
function Datos({ filas }: { filas: [string, string | undefined][] }) {
  return (
    <Card className="p-0">
      <dl className="divide-y divide-line">
        {filas.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="flex items-start justify-between gap-4 px-5 py-3.5">
            <dt className="shrink-0 text-sm text-muted">{etiqueta}</dt>
            <dd className={valor ? 'min-w-0 text-right text-[15px] font-semibold break-words text-text' : 'text-right text-[15px] text-muted'}>
              {valor || 'No registrado'}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

/** Detalle de una solicitud de registro de negocio, con Aceptar o Denegar. */
export default function DetallePostulacionPage() {
  const { postulacionId = '' } = useParams()
  const navigate = useNavigate()
  const query = usePostulacion(postulacionId)
  const aceptar = useAceptarPostulacion()
  const denegar = useDenegarPostulacion()
  const [confirmar, setConfirmar] = useState<'aceptar' | 'denegar' | null>(null)
  const negocio = query.data?.negocio ?? ''

  const resolver = async () => {
    if (!confirmar) return
    try {
      if (confirmar === 'aceptar') {
        await aceptar.mutateAsync(postulacionId)
        toast.success(`${negocio} ya forma parte de Kipu`)
      } else {
        await denegar.mutateAsync(postulacionId)
        toast.success('Postulación denegada')
      }
      navigate('/sistema/postulaciones', { replace: true })
    } catch (e) {
      applyApiError(e)
      setConfirmar(null)
    }
  }

  return (
    <ScreenLayout title="Postulación" back="/sistema/postulaciones">
      <QueryView query={query} loading={<Skeleton className="h-28 rounded-card" />}>
        {(p) => (
            <>
              <Card className="flex items-center gap-4">
                <Avatar name={p.negocio} className="size-16 rounded-2xl text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-lg leading-snug font-bold text-kipu-dark">{p.negocio}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-kipu-dark/85">
                    <RubroIcon rubro={p.rubro} />
                    {p.rubro}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">Enviada el {formatDate(p.fecha)}</p>
                </div>
              </Card>

              <SectionTitle>Responsable</SectionTitle>
              <Datos
                filas={[
                  ['Nombres', p.nombres],
                  ['Apellidos', p.apellidos],
                  ['DNI', p.dni],
                  ['Correo', p.correo],
                  ['Celular', p.celular],
                ]}
              />

              <SectionTitle>Negocio</SectionTitle>
              <Datos
                filas={[
                  ['Nombre del negocio', p.negocio],
                  ['RUC', p.ruc],
                  ['Rubro', p.rubro],
                  ['Ciudad', p.ciudad],
                  ['Distrito', p.distrito],
                  ['Dirección', p.direccion],
                ]}
              />

              <div className="mt-8 grid grid-cols-2 gap-3">
                <Button variant="danger" icon={X} onClick={() => setConfirmar('denegar')}>
                  Denegar
                </Button>
                <Button icon={Check} onClick={() => setConfirmar('aceptar')}>
                  Aceptar
                </Button>
              </div>
            </>
        )}
      </QueryView>

      <ConfirmSheet
        open={confirmar !== null}
        onClose={() => setConfirmar(null)}
        title={confirmar === 'aceptar' ? `¿Aceptar ${negocio}?` : `¿Denegar ${negocio}?`}
        confirmLabel={confirmar === 'aceptar' ? 'Aceptar' : 'Denegar'}
        tone={confirmar === 'aceptar' ? 'primary' : 'danger'}
        loading={aceptar.isPending || denegar.isPending}
        onConfirm={resolver}
      >
        <p className="text-muted">
          {confirmar === 'aceptar'
            ? 'La tienda se registrará y el responsable podrá ingresar con su DNI.'
            : 'La solicitud se quitará de la lista de postulaciones.'}
        </p>
      </ConfirmSheet>
    </ScreenLayout>
  )
}
