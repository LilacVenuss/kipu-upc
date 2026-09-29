import { useNavigate } from 'react-router'
import { useCrearTienda } from '@/services/queries'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { Button } from '@/shared/ui/Button'
import { toast } from '@/shared/ui/Toast'
import { TIENDA_FORM_ID, TiendaForm } from './TiendaForm'

export default function RegistrarTiendaPage() {
  const crear = useCrearTienda()
  const navigate = useNavigate()

  return (
    <ScreenLayout
      title="Registrar tienda"
      back="/sistema/tiendas"
      footer={
        <Button type="submit" form={TIENDA_FORM_ID} loading={crear.isPending}>
          Registrar
        </Button>
      }
    >
      <TiendaForm
        modo="crear"
        onSubmit={async ({ tienda, credenciales }) => {
          await crear.mutateAsync({ tienda, credenciales: credenciales! })
          toast.success('Tienda registrada')
          navigate('/sistema/tiendas', { replace: true })
        }}
      />
    </ScreenLayout>
  )
}
