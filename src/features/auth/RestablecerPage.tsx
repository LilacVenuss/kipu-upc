import { zodResolver } from '@hookform/resolvers/zod'
import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { api } from '@/services'
import { applyApiError, requerido } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
import { NoticeDialog } from '@/shared/ui/ConfirmDialog'
import { Field } from '@/shared/ui/inputs'
import { AuthHeading, AuthLayout, PasswordInput } from './AuthLayout'
import { password } from './registro-schemas'

const schema = z
  .object({ password, confirmar: requerido('Confirma tu contraseña') })
  .refine((v) => v.confirmar === v.password, { path: ['confirmar'], message: 'Las contraseñas no coinciden' })
type Values = z.infer<typeof schema>

/** Destino del enlace del correo de recuperación: el enlace abre una sesión temporal para fijar la contraseña nueva. */
export default function RestablecerPage() {
  const navigate = useNavigate()
  const [listo, setListo] = useState(false)
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { password: '', confirmar: '' } })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await api.auth.cambiarPassword(v.password)
      setListo(true)
    } catch (e) {
      applyApiError(e, form.setError)
    }
  })

  return (
    <AuthLayout title="Nueva contraseña" art={{ src: '/login-robot.webp', width: 941, height: 526 }} back="/login" backLabel="Volver a iniciar sesión">
      <AuthHeading title="Nueva contraseña" subtitle="Será tu contraseña para ingresar como negocio y como cliente" />

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <Field label="Nueva contraseña" error={errors.password?.message}>
          {(a) => <PasswordInput {...a} placeholder="Crea una contraseña" autoComplete="new-password" {...form.register('password')} />}
        </Field>
        <Field label="Confirmar contraseña" error={errors.confirmar?.message}>
          {(a) => <PasswordInput {...a} placeholder="Confirma tu contraseña" autoComplete="new-password" {...form.register('confirmar')} />}
        </Field>
        <Button type="submit" loading={isSubmitting} className="h-14 text-lg">
          Guardar contraseña
        </Button>
      </form>

      <Link to="/recuperar" className="mt-3 flex h-11 items-center justify-center text-[15px] font-semibold text-link">
        Pedir un enlace nuevo
      </Link>

      <NoticeDialog
        open={listo}
        onClose={() => navigate('/login', { replace: true })}
        icon={<CircleCheck className="size-9" strokeWidth={2} aria-hidden />}
        title="Contraseña actualizada"
        actionLabel="Iniciar sesión"
        message="Ya puedes ingresar con tu DNI y tu nueva contraseña."
      />
    </AuthLayout>
  )
}
