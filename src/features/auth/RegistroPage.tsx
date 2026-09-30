import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { IconButton } from '@/shared/ui/Button'

/** Registro: provisional hasta tener el diseño definitivo. */
export default function RegistroPage() {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Registro · Kipu'
  }, [])

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-[#DBF3E7] px-5 text-center">
      <IconButton
        icon={ArrowLeft}
        label="Volver"
        tone="soft"
        onClick={() => navigate(-1)}
        className="absolute top-[max(16px,env(safe-area-inset-top))] left-4 bg-white/80"
      />
      <KipuLogo className="h-16" />
      <h1 className="mt-6 text-[26px] font-extrabold tracking-tight">Registro</h1>
      <p className="mt-2 text-muted">Esta pantalla estará disponible pronto.</p>
    </div>
  )
}
