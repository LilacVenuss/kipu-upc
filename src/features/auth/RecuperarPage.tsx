import { zodResolver } from '@hookform/resolvers/zod'
import { IdCard, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { api } from '@/services'
import { applyApiError, requerido } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
import { NoticeDialog } from '@/shared/ui/ConfirmDialog'
import { Field } from '@/shared/ui/inputs'
import { AuthHeading, AuthLayout, Captcha, DigitsInput } from './AuthLayout'
import { captcha } from './registro-schemas'

const schema = z.object({ dni: requerido('Ingresa tu DNI').regex(/^\d{8,12}$/, 'El DNI tiene de 8 a 12 números'), captcha })
type Values = z.infer<typeof schema>

/** "¿Olvidaste tu contraseña?": con el DNI se envía un enlace al correo de la cuenta. */
export default function RecuperarPage() {
  const navigate = useNavigate()
  const [correo, setCorreo] = useState<string | null>(null)
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { dni: '', captcha: '' } })
  const { errors, isSubmitting } = form.formState
  // Cambiar la key vuelve a montar el captcha: el token anterior ya no sirve
  const [captchaKey, setCaptchaKey] = useState(0)

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      // El enlace del correo abre /restablecer en esta misma app
      const r = await api.auth.recuperar(v.dni, `${window.location.origin}/restablecer`, v.captcha)
      setCorreo(r.correo)
    } catch (e) {
      applyApiError(e, form.setError)
      form.setValue('captcha', '')
      setCaptchaKey((k) => k + 1)
    }
  })

  return (
    <AuthLayout title="Recuperar contraseña" art={{ src: '/login-robot.webp', width: 941, height: 526 }} back="/login" backLabel="Volver a iniciar sesión">
      <AuthHeading title="Recuperar contraseña" subtitle="Te enviaremos un enlace al correo de tu cuenta" />

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <Field label="DNI" error={errors.dni?.message}>
          {(a) => <DigitsInput {...a} icon={IdCard} placeholder="Ingresa tu DNI" maxLength={12} autoComplete="username" {...form.register('dni')} />}
        </Field>
        <Captcha key={captchaKey} error={errors.captcha?.message} onToken={(t) => form.setValue('captcha', t ?? '', { shouldValidate: form.formState.isSubmitted })} />
        <Button type="submit" loading={isSubmitting} className="h-14 text-lg">
          Enviar enlace
        </Button>
      </form>

      <Link to="/login" className="mt-3 flex h-11 items-center justify-center text-[15px] font-semibold text-link">
        Volver
      </Link>

      <NoticeDialog
        open={correo !== null}
        onClose={() => navigate('/login', { replace: true })}
        icon={<MailCheck className="size-9" strokeWidth={2} aria-hidden />}
        title="Revisa tu correo"
        actionLabel="Volver a iniciar sesión"
        message={`Te enviamos un enlace a ${correo} para crear una nueva contraseña. Si no lo ves, revisa la carpeta de spam.`}
      />
    </AuthLayout>
  )
}
