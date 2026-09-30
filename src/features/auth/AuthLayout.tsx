import { ArrowLeft, Eye, EyeOff, Lock, RefreshCw, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ComponentProps, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { cn } from '@/shared/lib/cn'
import { IconButton } from '@/shared/ui/Button'
import { SelectInput, TextInput } from '@/shared/ui/inputs'

interface AuthLayoutProps {
  /** Título de la pestaña */
  title: string
  /** Ilustración del robot (en /public) con su tamaño real */
  art: { src: string; width: number; height: number }
  /** Destino de la flecha ←; por defecto vuelve a la pantalla anterior */
  back?: string
  backLabel?: string
  children: ReactNode
  /** Contenido bajo la card (p. ej. cuentas de prueba) */
  footer?: ReactNode
}

/**
 * Pantallas de acceso (login y registro): ilustración arriba, flecha para volver
 * y card blanca que se superpone a la ilustración. Con sesión abierta, lleva al inicio del rol.
 */
export function AuthLayout({ title, art, back, backLabel = 'Volver', children, footer }: AuthLayoutProps) {
  const sesion = useSessionStore((s) => s.sesion)
  const navigate = useNavigate()

  useEffect(() => {
    document.title = `${title} · Kipu`
  }, [title])

  if (sesion) return <Navigate to={homeFor(sesion.rol)} replace />

  return (
    <div className="min-h-dvh bg-[#DBF3E7]">
      <div className="relative mx-auto max-w-[480px] pb-[max(24px,env(safe-area-inset-bottom))]">
        <img src={art.src} alt="" width={art.width} height={art.height} className="block h-auto w-full" />

        <IconButton
          icon={ArrowLeft}
          label={backLabel}
          tone="soft"
          onClick={() => (back ? navigate(back) : navigate(-1))}
          className="absolute top-[max(16px,env(safe-area-inset-top))] left-4 bg-white/85 shadow-card backdrop-blur"
        />

        <main className="relative z-10 -mt-4 px-4">
          <div className="rounded-[32px] bg-surface px-6 pt-7 pb-6 shadow-[0_16px_48px_rgb(6_78_59/0.12)]">{children}</div>
          {footer}
        </main>
      </div>
    </div>
  )
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <h1 className="text-center text-[28px] leading-tight font-extrabold tracking-tight text-text">{title}</h1>
      <p className="mt-1.5 text-center text-[15px] text-muted">{subtitle}</p>
    </>
  )
}

/* ---------- Campos rellenos menta con icono a la izquierda ---------- */

const soft = 'h-14 bg-kipu-mint-50 pl-13 ring-kipu-mint/70'
const iconClass = 'pointer-events-none absolute top-1/2 left-4.5 size-5.5 -translate-y-1/2 text-kipu-dark/80'

type InputProps = ComponentProps<typeof TextInput>

export function IconInput({ icon: Icon, className, ...rest }: InputProps & { icon: LucideIcon }) {
  return (
    <div className="relative">
      <Icon className={iconClass} strokeWidth={1.75} aria-hidden />
      <TextInput className={cn(soft, className)} {...rest} />
    </div>
  )
}

/** Solo dígitos: descarta cualquier otro carácter al escribir o pegar. */
export function DigitsInput({ onChange, ...rest }: InputProps & { icon: LucideIcon }) {
  return (
    <IconInput
      inputMode="numeric"
      {...rest}
      onChange={(e) => {
        e.target.value = e.target.value.replace(/\D/g, '')
        onChange?.(e)
      }}
    />
  )
}

export function PasswordInput(props: InputProps) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Lock className={iconClass} strokeWidth={1.75} aria-hidden />
      <TextInput {...props} type={show ? 'text' : 'password'} className={cn(soft, 'pr-13', props.className)} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute top-1/2 right-1.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-kipu-dark/80"
      >
        {show ? <EyeOff className="size-5.5" aria-hidden /> : <Eye className="size-5.5" aria-hidden />}
      </button>
    </div>
  )
}

export function IconSelect({ icon: Icon, className, ...rest }: ComponentProps<typeof SelectInput> & { icon: LucideIcon }) {
  return (
    <div className="relative">
      <Icon className={iconClass} strokeWidth={1.75} aria-hidden />
      <SelectInput className={cn(soft, 'invalid:text-muted/70', className)} {...rest} />
    </div>
  )
}

/** Captcha "No soy un robot" (visual por ahora; requisito del curso). */
export function Captcha({ error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { error?: string; ref?: Ref<HTMLInputElement> }) {
  return (
    <div>
      <label
        className={cn(
          'flex h-16 cursor-pointer items-center gap-3.5 rounded-2xl border bg-[#F8FAFB] px-4',
          error ? 'border-danger' : 'border-line',
        )}
      >
        <input type="checkbox" className="size-6 shrink-0 cursor-pointer accent-primary-strong" aria-invalid={error ? true : undefined} {...rest} />
        <span className="flex-1 text-[15px] text-text">No soy un robot</span>
        <RefreshCw className="size-7 text-[#4A90E2]" strokeWidth={2.25} aria-hidden />
      </label>
      {error && <p className="mt-1.5 px-1 text-[13px] font-medium text-danger">{error}</p>}
    </div>
  )
}
