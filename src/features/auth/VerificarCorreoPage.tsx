import { CircleCheck } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { ApiError } from '@/models'
import { api } from '@/services'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'
import { NoticeDialog } from '@/shared/ui/ConfirmDialog'
import { AuthHeading, AuthLayout } from './AuthLayout'

const LARGO = 6
const ESPERA_S = 60

/** Llega desde el registro (con el correo enmascarado) o desde el login cuando el correo aún no está confirmado. */
export interface VerificarState {
  dni: string
  correo?: string
  desdeLogin?: boolean
}

const mensaje = (e: unknown) => (e instanceof ApiError ? (e.fieldErrors?.codigo ?? e.message) : 'No se pudo completar. Intenta de nuevo.')

/** Confirma el correo con el código de 6 dígitos que envía Supabase al registrarse. */
export default function VerificarCorreoPage() {
  const navigate = useNavigate()
  const estado = useLocation().state as VerificarState | null
  const [correo, setCorreo] = useState(estado?.correo)
  const [codigo, setCodigo] = useState('')
  const [foco, setFoco] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState(estado?.desdeLogin ? 'Tu correo aún no está confirmado. Pide un código nuevo para continuar.' : null)
  const [verificando, setVerificando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [confirmada, setConfirmada] = useState(false)
  // Segundos para pedir otro código (Supabase permite uno por minuto); desde el login el anterior pudo vencer, se pide ya
  const [espera, setEspera] = useState(estado?.desdeLogin ? 0 : ESPERA_S)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  if (!estado?.dni) return <Navigate to="/login" replace />
  const { dni } = estado

  async function confirmar(valor = codigo) {
    if (valor.length !== LARGO) return setError('Ingresa los 6 dígitos del código')
    setVerificando(true)
    setError(null)
    try {
      await api.auth.verificarCorreo(dni, valor)
      setConfirmada(true)
    } catch (e) {
      setError(mensaje(e))
    } finally {
      setVerificando(false)
    }
  }

  async function reenviar() {
    setEnviando(true)
    setError(null)
    try {
      const r = await api.auth.reenviarCodigo(dni)
      setCorreo(r.correo)
      setCodigo('')
      setAviso(`Te enviamos un código nuevo a ${r.correo}.`)
      setEspera(ESPERA_S)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'YA_CONFIRMADO') return setConfirmada(true)
      // No es culpa del código: el aviso va arriba y las casillas no se marcan en rojo
      if (e instanceof ApiError && e.code === 'ESPERA') setEspera(ESPERA_S)
      setAviso(mensaje(e))
    } finally {
      setEnviando(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    confirmar()
  }

  return (
    <AuthLayout title="Confirma tu correo" art={{ src: '/registro-cliente.webp', width: 415, height: 188 }} back="/login" backLabel="Volver a iniciar sesión">
      <AuthHeading title="Confirma tu correo" subtitle={correo ? `Enviamos un código de 6 dígitos a ${correo}` : 'Te enviaremos un código de 6 dígitos a tu correo'} />

      {aviso && (
        <p role="status" className="mt-5 rounded-2xl bg-kipu-mint-50 px-4 py-3 text-[15px] text-text">
          {aviso}
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <label htmlFor="codigo" className="mb-2 block text-[15px] font-semibold text-text">
            Código de verificación
          </label>
          {/* Un solo input (pegar, autocompletar del teléfono, lectores de pantalla) dibujado como 6 casillas */}
          <div className="relative">
            <div aria-hidden className="grid grid-cols-6 gap-2">
              {Array.from({ length: LARGO }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    'num flex h-16 items-center justify-center rounded-2xl bg-kipu-mint-50 text-[28px] font-extrabold text-text ring-1 transition-shadow',
                    error ? 'ring-2 ring-danger' : foco && i === Math.min(codigo.length, LARGO - 1) ? 'ring-2 ring-primary-strong' : codigo[i] ? 'ring-kipu-emerald' : 'ring-kipu-mint/70',
                  )}
                >
                  {codigo[i] ?? ''}
                </span>
              ))}
            </div>
            <input
              id="codigo"
              value={codigo}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, LARGO)
                setCodigo(v)
                setError(null)
                // Al completar los 6 dígitos se confirma solo
                if (v.length === LARGO && !verificando) confirmar(v)
              }}
              onFocus={() => setFoco(true)}
              onBlur={() => setFoco(false)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={LARGO}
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

        <Button type="submit" loading={verificando} className="h-14 text-lg">
          Confirmar
        </Button>
      </form>

      <p className="mt-5 text-center text-[15px] text-muted">
        ¿No te llegó?{' '}
        {espera > 0 ? (
          <span>
            Puedes pedir otro en <span className="num font-semibold text-text">{espera} s</span>
          </span>
        ) : (
          <button type="button" onClick={reenviar} disabled={enviando} className="inline-block py-3 -my-3 font-semibold text-link underline underline-offset-2 disabled:opacity-60">
            {enviando ? 'Enviando…' : 'Reenviar código'}
          </button>
        )}
      </p>
      <p className="mt-2 text-center text-sm text-muted">Revisa también la carpeta de spam.</p>

      <NoticeDialog
        open={confirmada}
        onClose={() => navigate('/login', { replace: true })}
        icon={<CircleCheck className="size-9" strokeWidth={2} aria-hidden />}
        title="Cuenta confirmada"
        actionLabel="Iniciar sesión"
        message="Tu correo quedó confirmado. Ya puedes ingresar con tu DNI. Verás tus deudas cuando una tienda te registre como cliente."
      />
    </AuthLayout>
  )
}
