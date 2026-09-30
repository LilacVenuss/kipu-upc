import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Eye, EyeOff, Lock, RefreshCw, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { api } from '@/services'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { requerido } from '@/shared/lib/forms'
import { Button, IconButton } from '@/shared/ui/Button'
import { Field, TextInput } from '@/shared/ui/inputs'

const schema = z.object({
  usuario: requerido('Ingresa tu DNI').regex(/^\d{8,12}$/, 'El DNI tiene de 8 a 12 números'),
  password: requerido('Ingresa tu contraseña'),
})
type Values = z.infer<typeof schema>

const demo = [
  ['Admin sistema', '10203040'],
  ['Admin negocio', '41526374'],
  ['Cliente', '45678912'],
] as const

export default function LoginPage() {
  const sesion = useSessionStore((s) => s.sesion)
  const setSesion = useSessionStore((s) => s.setSesion)
  const navigate = useNavigate()
  const location = useLocation()
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Captcha solo visual por ahora (requisito del curso); se hará funcional más adelante
  const [noRobot, setNoRobot] = useState(false)
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { usuario: '', password: '' } })
  const { errors, isSubmitting } = form.formState
  // El DNI solo acepta números: se descarta cualquier otro carácter al escribir o pegar
  const dni = form.register('usuario')

  useEffect(() => {
    document.title = 'Iniciar sesión · Kipu'
  }, [])

  if (sesion) return <Navigate to={homeFor(sesion.rol)} replace />

  const onSubmit = form.handleSubmit(async (v) => {
    setError(null)
    try {
      const s = await api.auth.login(v)
      setSesion(s)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from.startsWith(homeFor(s.rol).split('/').slice(0, 2).join('/')) ? from : homeFor(s.rol), { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo ingresar')
    }
  })

  // Campo relleno menta con icono a la izquierda (estilo del login)
  const soft = 'h-14 bg-kipu-mint-50 pl-13 ring-kipu-mint/70'
  const icon = 'pointer-events-none absolute top-1/2 left-4.5 size-5.5 -translate-y-1/2 text-kipu-dark/80'

  return (
    <div className="min-h-dvh bg-[#DBF3E7]">
      <div className="relative mx-auto max-w-[480px] pb-[max(24px,env(safe-area-inset-bottom))]">
        {/* Ilustración del robot Kipu */}
        <img src="/login-robot.webp" alt="" width={941} height={526} className="block aspect-[941/526] w-full object-cover" />

        {/* Volver a la bienvenida */}
        <IconButton
          icon={ArrowLeft}
          label="Volver a la bienvenida"
          tone="soft"
          onClick={() => navigate('/')}
          className="absolute top-[max(16px,env(safe-area-inset-top))] left-4 bg-white/80 backdrop-blur"
        />

        <main className="relative z-10 -mt-3 px-4">
          <div className="rounded-[32px] bg-surface px-6 pt-7 pb-6 shadow-[0_16px_48px_rgb(6_78_59/0.12)]">
            <KipuLogo className="mx-auto h-16" />
            <h1 className="mt-5 text-center text-[28px] leading-tight font-extrabold tracking-tight text-text">Iniciar sesión</h1>
            <p className="mt-1.5 text-center text-[15px] text-muted">Accede a tu cuenta Kipu</p>

            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
              <Field label="DNI" error={errors.usuario?.message}>
                {(a) => (
                  <div className="relative">
                    <UserRound className={icon} strokeWidth={1.75} aria-hidden />
                    <TextInput
                      {...a}
                      placeholder="Ingresa tu DNI"
                      inputMode="numeric"
                      maxLength={12}
                      autoComplete="username"
                      className={soft}
                      {...dni}
                      onChange={(e) => {
                        e.target.value = e.target.value.replace(/\D/g, '')
                        return dni.onChange(e)
                      }}
                    />
                  </div>
                )}
              </Field>

              <div>
                <Field label="Contraseña" error={errors.password?.message}>
                  {(a) => (
                    <div className="relative">
                      <Lock className={icon} strokeWidth={1.75} aria-hidden />
                      <TextInput
                        {...a}
                        type={show ? 'text' : 'password'}
                        placeholder="Ingresa tu contraseña"
                        autoComplete="current-password"
                        className={soft + ' pr-13'}
                        {...form.register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShow((v) => !v)}
                        aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute top-1/2 right-1.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-kipu-dark/80"
                      >
                        {show ? <EyeOff className="size-5.5" aria-hidden /> : <Eye className="size-5.5" aria-hidden />}
                      </button>
                    </div>
                  )}
                </Field>
                {/* Recuperación de contraseña: se hará funcional más adelante */}
                <div className="mt-2 flex justify-end">
                  <button type="button" className="text-sm font-semibold text-primary-strong underline underline-offset-2">
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              </div>

              {/* Captcha (visual) */}
              <label className="flex h-16 cursor-pointer items-center gap-3.5 rounded-2xl border border-line bg-[#F8FAFB] px-4">
                <input
                  type="checkbox"
                  checked={noRobot}
                  onChange={(e) => setNoRobot(e.target.checked)}
                  className="size-6 shrink-0 cursor-pointer accent-primary-strong"
                />
                <span className="flex-1 text-[15px] text-text">No soy un robot</span>
                <RefreshCw className="size-7 text-[#4A90E2]" strokeWidth={2.25} aria-hidden />
              </label>

              {error && (
                <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">
                  {error}
                </p>
              )}

              <Button type="submit" loading={isSubmitting} className="h-14 text-lg">
                Ingresar
              </Button>
            </form>

            <div className="mt-6 flex items-center gap-3 text-[15px]">
              <span className="h-px flex-1 bg-line" aria-hidden />
              <p className="text-muted">
                ¿No tienes cuenta?{' '}
                <Link to="/registro" className="font-semibold text-primary-strong">
                  Regístrate
                </Link>
              </p>
              <span className="h-px flex-1 bg-line" aria-hidden />
            </div>
          </div>

          {import.meta.env.VITE_API_MODE !== 'http' && (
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
          )}
        </main>
      </div>
    </div>
  )
}
