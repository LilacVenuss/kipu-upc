import { ArrowLeft, Eye, EyeOff, Lock, type LucideIcon, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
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

/* ---------- Captcha (Cloudflare Turnstile) ---------- */

// Sin VITE_TURNSTILE_SITE_KEY se usa la clave de prueba de Cloudflare: siempre pasa (sirve en el modo mock y en localhost)
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA'

declare global {
  interface Window {
    turnstile?: {
      render(el: HTMLElement, opciones: Record<string, unknown>): string
      execute(id: string): void
      reset(id: string): void
      remove(id: string): void
    }
  }
}

let script: Promise<void> | null = null
function cargarTurnstile() {
  script ??= new Promise<void>((listo, falla) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = () => listo()
    s.onerror = () => {
      script = null
      falla(new Error('No cargó Turnstile'))
    }
    document.head.appendChild(s)
  })
  return script
}

/**
 * Captcha real: casilla "No soy un robot" que no hace nada hasta que la persona la toca; recién ahí corre la
 * verificación de Cloudflare (widget con `execution: 'execute'`, que aparece en su lugar). Entrega el token con
 * `onToken` (null si vence o falla, y la casilla vuelve). Cada token sirve una sola vez: tras enviar el formulario,
 * cambia la `key` del componente para pedir uno nuevo.
 */
export function Captcha({ onToken, error }: { onToken: (token: string | null) => void; error?: string }) {
  const caja = useRef<HTMLDivElement>(null)
  const widget = useRef<string | undefined>(undefined)
  const avisar = useRef(onToken)
  const [sinConexion, setSinConexion] = useState(false)
  const [tocado, setTocado] = useState(false)

  useEffect(() => {
    avisar.current = onToken
  }, [onToken])

  useEffect(() => {
    let vivo = true
    // Venció o falló: se rearma y vuelve la casilla para intentarlo otra vez
    const reiniciar = () => {
      avisar.current(null)
      setTocado(false)
      if (widget.current) window.turnstile?.reset(widget.current)
    }
    cargarTurnstile()
      .then(() => {
        if (!vivo || !caja.current || !window.turnstile) return
        widget.current = window.turnstile.render(caja.current, {
          sitekey: SITE_KEY,
          language: 'es',
          theme: 'light',
          size: 'flexible',
          // No verifica al cargar la página: espera a turnstile.execute() (al tocar la casilla) y solo entonces se muestra
          execution: 'execute',
          appearance: 'execute',
          callback: (token: string) => avisar.current(token),
          'expired-callback': reiniciar,
          'error-callback': reiniciar,
        })
      })
      .catch(() => vivo && setSinConexion(true))
    return () => {
      vivo = false
      if (widget.current) window.turnstile?.remove(widget.current)
    }
  }, [])

  function verificar() {
    if (!widget.current || !window.turnstile) return setSinConexion(true)
    setTocado(true)
    window.turnstile.execute(widget.current)
  }

  return (
    <div>
      {!tocado && (
        <button
          type="button"
          role="checkbox"
          aria-checked={false}
          onClick={verificar}
          className={cn(
            'pressable flex h-[65px] w-full items-center gap-3 rounded-2xl bg-surface px-4 text-left ring-1 ring-line hover:bg-surface-soft',
            error && 'ring-2 ring-danger',
          )}
        >
          <span aria-hidden className="size-7 shrink-0 rounded-md bg-white ring-2 ring-muted/50" />
          <span className="flex-1 text-[15px] font-semibold text-text">No soy un robot</span>
          <ShieldCheck aria-hidden className="size-6 text-muted" strokeWidth={1.75} />
        </button>
      )}
      {/* El widget de Cloudflare ocupa el lugar de la casilla al tocarla */}
      <div ref={caja} className="overflow-hidden rounded-2xl" />
      {sinConexion && <p className="mt-1.5 px-1 text-[13px] font-medium text-danger">No se pudo cargar el captcha. Revisa tu conexión y recarga la página.</p>}
      {error && <p className="mt-1.5 px-1 text-[13px] font-medium text-danger">{error}</p>}
    </div>
  )
}

export const LARGO_CODIGO = 6

/**
 * Código de 6 dígitos del correo. Un solo input (pegar, autocompletar del teléfono, lectores de pantalla)
 * dibujado como 6 casillas; `onCompleto` se llama al escribir el sexto dígito.
 */
export function CodigoInput({ value, onChange, onCompleto, error }: { value: string; onChange: (v: string) => void; onCompleto: (v: string) => void; error?: string | null }) {
  const [foco, setFoco] = useState(false)
  return (
    <div>
      <label htmlFor="codigo" className="mb-2 block text-[15px] font-semibold text-text">
        Código de verificación
      </label>
      <div className="relative">
        <div aria-hidden className="grid grid-cols-6 gap-2">
          {Array.from({ length: LARGO_CODIGO }, (_, i) => (
            <span
              key={i}
              className={cn(
                'num flex h-16 items-center justify-center rounded-2xl bg-kipu-mint-50 text-[28px] font-extrabold text-text ring-1 transition-shadow',
                error ? 'ring-2 ring-danger' : foco && i === Math.min(value.length, LARGO_CODIGO - 1) ? 'ring-2 ring-primary-strong' : value[i] ? 'ring-kipu-emerald' : 'ring-kipu-mint/70',
              )}
            >
              {value[i] ?? ''}
            </span>
          ))}
        </div>
        <input
          id="codigo"
          value={value}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '').slice(0, LARGO_CODIGO)
            onChange(v)
            if (v.length === LARGO_CODIGO) onCompleto(v)
          }}
          onFocus={() => setFoco(true)}
          onBlur={() => setFoco(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={LARGO_CODIGO}
          autoFocus
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'codigo-error' : undefined}
          className="absolute inset-0 h-full w-full cursor-text opacity-0"
        />
      </div>
      {error && (
        <p id="codigo-error" role="alert" className="mt-1.5 px-1 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
