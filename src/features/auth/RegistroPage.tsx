import { ChevronRight, Store, UserRound, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { AuthHeading, AuthLayout } from './AuthLayout'

const OPCIONES: { to: string; icon: LucideIcon; relleno?: boolean; titulo: string; texto: string }[] = [
  { to: '/registro/cliente', icon: UserRound, relleno: true, titulo: 'Registrarme como cliente', texto: 'Accede a todos nuestros servicios financieros.' },
  { to: '/registro/negocio', icon: Store, titulo: 'Solicitar registro de negocio', texto: 'Registra tu negocio y sé parte de Kipu.' },
]

/** Crear cuenta: elige entre registrarse como cliente o solicitar el registro de un negocio. */
export default function RegistroPage() {
  return (
    <AuthLayout title="Crear cuenta" art={{ src: '/registro-opciones.webp', width: 425, height: 396 }} back="/" backLabel="Volver a la bienvenida">
      <AuthHeading title="Crear cuenta" subtitle="Elige cómo deseas continuar" />

      <ul className="mt-6 space-y-3">
        {OPCIONES.map(({ to, icon: Icon, relleno, titulo, texto }) => (
          <li key={to}>
            <Link
              to={to}
              className="pressable flex items-center gap-4 rounded-3xl bg-surface p-4 ring-1 ring-line ring-inset transition-colors hover:bg-kipu-mint-50/60"
            >
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-kipu-mint-50 text-kipu-dark">
                <Icon className="size-8" strokeWidth={2} fill={relleno ? 'currentColor' : 'none'} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] leading-snug font-bold text-text">{titulo}</span>
                <span className="mt-1 block text-sm leading-snug text-muted">{texto}</span>
              </span>
              <ChevronRight className="size-6 shrink-0 text-kipu-dark" strokeWidth={2} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-center text-[15px] text-muted">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" className="inline-block py-3 -my-3 font-semibold text-link underline underline-offset-2">
          Inicia sesión
        </Link>
      </p>
    </AuthLayout>
  )
}
