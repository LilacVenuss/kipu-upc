import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { homeFor, useSessionStore } from '@/app/stores/session'
import { api } from '@/services'
import { KipuLogo } from '@/shared/components/KipuLogo'
import { requerido } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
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
    document.title = 'Ingresar · Kipu'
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

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden px-5 pt-[max(56px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      {/* Cuerdas decorativas */}
      <svg className="pointer-events-none absolute -top-6 -right-10 h-72 w-56 opacity-70" viewBox="0 0 220 280" fill="none" aria-hidden>
        <path d="M40 0v200" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
        <path d="M110 0v140" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
        <path d="M180 0v90" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
        <circle cx="40" cy="200" r="9" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="3" />
        <circle cx="110" cy="140" r="9" fill="#ECFDF5" stroke="#00B86B" strokeWidth="3" />
        <circle cx="180" cy="90" r="9" fill="#16E085" />
      </svg>

      <main className="relative flex flex-1 flex-col">
        <KipuLogo className="h-12 self-start" />
        <h1 className="mt-10 text-[30px] leading-tight font-bold tracking-tight">Ingresar</h1>

        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
          <Field label="Usuario" error={errors.usuario?.message}>
            {(a) => <TextInput {...a} autoComplete="username" autoCapitalize="none" {...form.register('usuario')} />}
          </Field>
          <Field label="Contraseña" error={errors.password?.message}>
            {(a) => (
              <div className="relative">
                <TextInput {...a} type={show ? 'text' : 'password'} autoComplete="current-password" className="pr-13" {...form.register('password')} />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute top-1/2 right-1 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted"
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

          <div className="pt-2">
            <Button type="submit" loading={isSubmitting}>
              Ingresar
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
