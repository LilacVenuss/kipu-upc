import { type FormEvent, useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { destinoTrasIngreso, useSessionStore } from '@/app/stores/session'
import { ApiError } from '@/models'
import { api } from '@/services'
import { Button } from '@/shared/ui/Button'
import { AuthHeading, AuthLayout, CodigoInput, LARGO_CODIGO } from './AuthLayout'

const ESPERA_S = 60

/** Llega desde el login tras DNI + contraseña correctos. Nunca lleva la contraseña. */
export interface CodigoIngresoState {
  dni: string
  correo: string
  from?: string
}

/** Segundo paso del ingreso (doble factor): el código de 6 dígitos que se envió al correo. */
export default function CodigoIngresoPage() {
  const navigate = useNavigate()
  const setSesion = useSessionStore((s) => s.setSesion)
  const estado = useLocation().state as CodigoIngresoState | null
  const [correo, setCorreo] = useState(estado?.correo)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [verificando, setVerificando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [espera, setEspera] = useState(ESPERA_S)

  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  if (!estado?.dni) return <Navigate to="/login" replace />
  const { dni, from } = estado

  // Venció o se acabaron los intentos: vuelve al login con el aviso
  const alLogin = (e: ApiError) => navigate('/login', { replace: true, state: { aviso: e.message, from } })

  async function confirmar(valor = codigo) {
    if (valor.length !== LARGO_CODIGO) return setError('Ingresa los 6 dígitos del código')
    setVerificando(true)
    setError(null)
    try {
      const s = await api.auth.verificarIngreso(dni, valor)
      setSesion(s)
      navigate(destinoTrasIngreso(s.rol, from), { replace: true })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'CODIGO_VENCIDO') return alLogin(e)
      setError(e instanceof ApiError ? (e.fieldErrors?.codigo ?? e.message) : 'No se pudo completar. Intenta de nuevo.')
      setCodigo('')
    } finally {
      setVerificando(false)
    }
  }

  async function reenviar() {
    setEnviando(true)
    setError(null)
    try {
      const r = await api.auth.reenviarCodigoIngreso(dni)
      setCorreo(r.correo)
      setCodigo('')
      setAviso(`Te enviamos un código nuevo a ${r.correo}.`)
      setEspera(ESPERA_S)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'CODIGO_VENCIDO') return alLogin(e)
      if (e instanceof ApiError && e.code === 'ESPERA') setEspera(ESPERA_S)
      setAviso(e instanceof Error ? e.message : 'No se pudo enviar el código.')
    } finally {
      setEnviando(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    confirmar()
  }

  return (
    <AuthLayout title="Revisa tu correo" art={{ src: '/login-robot.webp', width: 941, height: 526 }} back="/login" backLabel="Volver a iniciar sesión">
      <AuthHeading title="Revisa tu correo" subtitle={`Para proteger tu cuenta, enviamos un código de 6 dígitos a ${correo}`} />

      {aviso && (
        <p role="status" className="mt-5 rounded-2xl bg-kipu-mint-50 px-4 py-3 text-[15px] text-text">
          {aviso}
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <CodigoInput
          value={codigo}
          error={error}
          onChange={(v) => {
            setCodigo(v)
            setError(null)
          }}
          onCompleto={(v) => !verificando && confirmar(v)}
        />
        <Button type="submit" loading={verificando} className="h-14 text-lg">
          Ingresar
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
      <p className="mt-2 text-center text-sm text-muted">El código vence en 10 minutos. Revisa también la carpeta de spam.</p>
    </AuthLayout>
  )
}
