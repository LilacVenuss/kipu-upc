import { X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { QuipuStepper } from '@/shared/components/finance'
import { IconButton } from '@/shared/ui/Button'

export const PASOS = ['Cliente', 'Ítems', 'Modalidad', 'Simulación']

export function CompraStepper({ paso }: { paso: number }) {
  return <QuipuStepper steps={PASOS} current={paso} />
}

/** Cancela la compra en curso y vuelve a Inicio. */
export function CancelarCompra() {
  const reset = useCompraDraft((s) => s.reset)
  const navigate = useNavigate()
  return (
    <IconButton
      icon={X}
      label="Cancelar compra"
      onClick={() => {
        reset()
        navigate('/negocio', { replace: true })
      }}
    />
  )
}
