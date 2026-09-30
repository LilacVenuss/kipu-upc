import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, Eye, EyeOff, IdCard, Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { api } from '@/services'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { requerido } from '@/shared/lib/forms'
import { Button, IconButton } from '@/shared/ui/Button'
import { Field, TextInput } from '@/shared/ui/inputs'

const schema = z.object({ usuario: requerido('Ingresa tu usuario'), password: requerido('Ingresa tu contraseña') })
type Values = z.infer<typeof schema>

const demo = [
  ['Admin sistema', 'admin'],
  ['Admin negocio', 'rosa'],
  ['Cliente', '45678912'],
] as const

export default function LoginPage() {
  const sesion = useSessionStore((s) => s.sesion)
  const setSesion = useSessionStore((s) => s.setSesion)
  const navigate = useNavigate()
  const location = useLocation()
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { usuario: '', password: '' } })
  const { errors, isSubmitting } = form.formState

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
  const soft = 'bg-surface-soft pl-12 ring-kipu-mint/60'
  const icon = 'pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-kipu-dark/70'

  return (
    <div className="relative flex min-h-dvh flex-col bg-gradient-to-b from-kipu-mint-50 to-bg px-5 pt-[max(48px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      {/* Volver a la bienvenida */}
      <IconButton
        icon={ArrowLeft}
        label="Volver a la bienvenida"
        tone="soft"
        onClick={() => navigate('/')}
        className="absolute top-[max(16px,env(safe-area-inset-top))] left-4"
      />

      <main className="flex flex-1 flex-col">
        <KipuLogo className="h-[84px] self-center transition-[opacity,transform] duration-500 ease-[var(--ease-out-strong)] starting:translate-y-2 starting:opacity-0" />
        <h1 className="mt-7 text-center text-[26px] leading-tight font-bold tracking-tight">Iniciar sesión</h1>

        <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5 rounded-card bg-surface p-5 shadow-card">
          <Field label="Usuario o documento" error={errors.usuario?.message}>
            {(a) => (
              <div className="relative">
                <IdCard className={icon} strokeWidth={1.75} aria-hidden />
                <TextInput {...a} placeholder="Ingresa tu usuario" autoComplete="username" autoCapitalize="none" className={soft} {...form.register('usuario')} />
              </div>
            )}
          </Field>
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
                  className="absolute top-1/2 right-1 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-kipu-dark/70"
                >
                  {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                </button>
              </div>
            )}
          </Field>

          {error && (
            <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">
              {error}
            </p>
          )}

          <div className="pt-1">
            <Button type="submit" loading={isSubmitting}>
              Ingresar
              <ArrowRight className="size-5" strokeWidth={2.25} aria-hidden />
            </Button>
          </div>
        </form>

        {import.meta.env.VITE_API_MODE !== 'http' && (
          <details className="mt-auto pt-10 text-sm text-muted">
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
  )
}
