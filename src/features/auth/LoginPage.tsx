import { zodResolver } from '@hookform/resolvers/zod'
import { Store, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import type { Rol } from '@/models'
import { ApiError } from '@/models'
import { api } from '@/services'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { requerido } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/inputs'
import { AuthHeading, AuthLayout, Captcha, DigitsInput, PasswordInput } from './AuthLayout'
import type { CodigoIngresoState } from './CodigoIngresoPage'
import type { VerificarState } from './VerificarCorreoPage'

const schema = z.object({
  usuario: requerido('Ingresa tu DNI').regex(/^\d{8,12}$/, 'El DNI tiene de 8 a 12 números'),
  password: requerido('Ingresa tu contraseña'),
})
type Values = z.infer<typeof schema>

const demo = [
  ['Admin sistema', '10203040'],
  ['Cliente', '45678912'],
  ['Admin negocio (y cliente)', '41526374'],
] as const

export default function LoginPage() {
  const navigate = useNavigate()
  // from: ruta pedida antes del login; aviso: el código del correo venció (viene de /login/codigo)
  const estadoRuta = useLocation().state as { from?: string; aviso?: string } | null
  const [error, setError] = useState<string | null>(estadoRuta?.aviso ?? null)
  // El DNI tiene cuenta de negocio y de cliente con la misma contraseña: elige con cuál entrar
  const [elegirRol, setElegirRol] = useState(false)
  const [entrando, setEntrando] = useState<Rol | null>(null)
  // Token del captcha; cada intento de ingreso lo gasta y se pide otro cambiando la key del widget
  const [captcha, setCaptcha] = useState<string | null>(null)
  const [captchaKey, setCaptchaKey] = useState(0)
  const [errorCaptcha, setErrorCaptcha] = useState<string>()
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { usuario: '', password: '' } })
  const { errors, isSubmitting } = form.formState

  // Si cambia el DNI o la contraseña, se vuelve a preguntar al ingresar
  useEffect(() => {
    const sub = form.watch(() => setElegirRol(false))
    return () => sub.unsubscribe()
  }, [form])

  async function ingresar(v: Values, rol?: Rol) {
    setError(null)
    if (!captcha) return setErrorCaptcha('Estamos verificando que no eres un robot. Espera un momento y vuelve a intentarlo.')
    // El token se gasta en este intento: si no entra, el siguiente necesita uno nuevo
    setCaptcha(null)
    setCaptchaKey((k) => k + 1)
    try {
      // Nunca abre sesión: con la contraseña correcta envía el código al correo (CODIGO_ENVIADO)
      await api.auth.login({ ...v, rol, captcha })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'CODIGO_ENVIADO') {
        const estado: CodigoIngresoState = { dni: v.usuario, correo: e.fieldErrors?.correo ?? 'tu correo', from: estadoRuta?.from }
        navigate('/login/codigo', { state: estado })
      } else if (e instanceof ApiError && e.code === 'ELEGIR_ROL') setElegirRol(true)
      else if (e instanceof ApiError && e.code === 'CORREO_SIN_CONFIRMAR') navigate('/registro/verificar', { state: { dni: v.usuario, desdeLogin: true } satisfies VerificarState })
      // En el recuadro de error y no bajo el captcha: ese mensaje se borra en cuanto el widget da el token nuevo
      else if (e instanceof ApiError && e.code === 'CAPTCHA') setError('No pudimos verificar que no eres un robot. Espera un momento y vuelve a intentarlo.')
      else setError(e instanceof Error ? e.message : 'No se pudo ingresar')
    }
  }

  const onSubmit = form.handleSubmit((v) => {
    setElegirRol(false)
    return ingresar(v)
  })

  async function ingresarComo(rol: Rol) {
    setEntrando(rol)
    await ingresar(form.getValues(), rol)
    setEntrando(null)
  }

  return (
    <AuthLayout
      title="Iniciar sesión"
      art={{ src: '/login-robot.webp', width: 941, height: 526 }}
      back="/"
      backLabel="Volver a la bienvenida"
      footer={
        // Las mismas cuentas de prueba existen en el mock y en Supabase (scripts/seed.ts)
        (
          <details className="mt-6 text-sm text-muted">
            <summary className="flex h-11 cursor-pointer items-center justify-center font-semibold">Cuentas de prueba</summary>
            <ul className="mt-2 space-y-1 rounded-2xl bg-surface p-3 shadow-card">
              {demo.map(([rol, u]) => (
                <li key={u}>
                  <button
                    type="button"
                    className="flex h-11 w-full items-center justify-between rounded-xl px-3 hover:bg-surface-soft"
                    onClick={() => {
                      form.setValue('usuario', u)
                      form.setValue('password', 'kipu123')
                    }}
                  >
                    <span>{rol}</span>
                    <span className="num font-semibold text-text">{u}</span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )
      }
    >
      <KipuLogo className="mx-auto mb-5 h-16" />
      <AuthHeading title="Iniciar sesión" subtitle="Accede a tu cuenta Kipu" />

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <Field label="DNI" error={errors.usuario?.message}>
          {(a) => <DigitsInput {...a} icon={UserRound} placeholder="Ingresa tu DNI" maxLength={12} autoComplete="username" {...form.register('usuario')} />}
        </Field>

        <div>
          <Field label="Contraseña" error={errors.password?.message}>
            {(a) => <PasswordInput {...a} placeholder="Ingresa tu contraseña" autoComplete="current-password" {...form.register('password')} />}
          </Field>
          <p className="mt-2 text-right text-sm">
            <Link to="/recuperar" className="inline-block py-3 -my-3 font-semibold text-link underline underline-offset-2">
              ¿Olvidaste tu contraseña?
            </Link>
          </p>
        </div>

        <Captcha
          key={captchaKey}
          error={errorCaptcha}
          onToken={(t) => {
            setCaptcha(t)
            if (t) setErrorCaptcha(undefined)
          }}
        />

        {error && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">
            {error}
          </p>
        )}

        {elegirRol ? (
          <div role="group" aria-labelledby="elegir-rol" className="space-y-3 rounded-2xl bg-kipu-mint-50 p-4">
            <p id="elegir-rol" className="text-[15px] font-semibold text-text">
              Tienes cuenta de negocio y de cliente. ¿Cómo quieres ingresar?
            </p>
            <Button type="button" icon={Store} loading={entrando === 'ADMIN_NEGOCIO'} disabled={!!entrando || !captcha} onClick={() => ingresarComo('ADMIN_NEGOCIO')}>
              Como negocio
            </Button>
            <Button type="button" icon={UserRound} variant="secondary" loading={entrando === 'CLIENTE'} disabled={!!entrando || !captcha} onClick={() => ingresarComo('CLIENTE')}>
              Como cliente
            </Button>
          </div>
        ) : (
          <Button type="submit" loading={isSubmitting} className="h-14 text-lg">
            Ingresar
          </Button>
        )}
      </form>

      <div className="mt-6 flex items-center gap-3 text-[15px]">
        <span className="h-px flex-1 bg-line" aria-hidden />
        <p className="text-muted">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="inline-block py-3 -my-3 font-semibold text-link underline underline-offset-2">
            Regístrate
          </Link>
        </p>
        <span className="h-px flex-1 bg-line" aria-hidden />
      </div>
    </AuthLayout>
  )
}
