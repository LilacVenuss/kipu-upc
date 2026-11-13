import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, IdCard, Mail, Smartphone, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { useRegistrarCliente } from '@/services/queries'
import { applyApiError, requerido } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/inputs'
import { AceptarTerminos } from './AceptarTerminos'
import { AuthHeading, AuthLayout, Captcha, DigitsInput, IconInput, PasswordInput } from './AuthLayout'
import { apellidos, captcha, celular, terminos, correo, dni, EDAD_MINIMA, fechaNacimiento, haceAnios, nombres, password } from './registro-schemas'
import type { VerificarState } from './VerificarCorreoPage'

const schema = z
  .object({ dni, nombres, apellidos, fechaNacimiento, correo, celular, password, confirmar: requerido('Confirma tu contraseña'), captcha, terminos })
  .refine((v) => v.confirmar === v.password, { path: ['confirmar'], message: 'Las contraseñas no coinciden' })
type Values = z.infer<typeof schema>

/** Registro de cliente: crea su acceso. Ve sus deudas cuando las tiendas lo registren con su DNI. */
export default function RegistroClientePage() {
  const navigate = useNavigate()
  const registrar = useRegistrarCliente()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { dni: '', nombres: '', apellidos: '', fechaNacimiento: '', correo: '', celular: '', password: '', confirmar: '', captcha: '', terminos: false },
  })
  const { errors, isSubmitting } = form.formState
  const reg = form.register
  // Cambiar la key vuelve a montar el captcha: el token anterior ya no sirve
  const [captchaKey, setCaptchaKey] = useState(0)
  const nuevoCaptcha = () => {
    form.setValue('captcha', '')
    setCaptchaKey((k) => k + 1)
  }

  const onSubmit = form.handleSubmit(async ({ confirmar: _c, terminos: _t, ...v }) => {
    try {
      const { correo } = await registrar.mutateAsync(v)
      // La cuenta queda creada pero sin confirmar: sigue con el código que llegó al correo
      navigate('/registro/verificar', { replace: true, state: { dni: v.dni, correo } satisfies VerificarState })
    } catch (e) {
      applyApiError(e, form.setError)
      // El token ya se usó: se pide uno nuevo para el siguiente intento
      nuevoCaptcha()
    }
  })

  return (
    <AuthLayout title="Registro de cliente" art={{ src: '/registro-cliente.webp', width: 415, height: 188 }} back="/registro">
      <AuthHeading title="Registro de cliente" subtitle="Crea tu acceso a Kipu" />

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <Field label="DNI" error={errors.dni?.message}>
          {(a) => <DigitsInput {...a} icon={IdCard} placeholder="Ingresa tu DNI" maxLength={8} autoComplete="off" {...reg('dni')} />}
        </Field>
        <Field label="Nombres" error={errors.nombres?.message}>
          {(a) => <IconInput {...a} icon={UserRound} placeholder="Ingresa tus nombres" autoComplete="given-name" {...reg('nombres')} />}
        </Field>
        <Field label="Apellidos" error={errors.apellidos?.message}>
          {(a) => <IconInput {...a} icon={UserRound} placeholder="Ingresa tus apellidos" autoComplete="family-name" {...reg('apellidos')} />}
        </Field>
        <Field label="Fecha de nacimiento" info={`Debes ser mayor de ${EDAD_MINIMA} años.`} error={errors.fechaNacimiento?.message}>
          {(a) => (
            <IconInput {...a} icon={CalendarDays} type="date" min="1900-01-01" max={haceAnios(EDAD_MINIMA)} autoComplete="bday" {...reg('fechaNacimiento')} />
          )}
        </Field>
        <Field label="Correo" info="Con él podrás recuperar tu contraseña. No puede estar registrado con otro DNI." error={errors.correo?.message}>
          {(a) => <IconInput {...a} icon={Mail} type="email" inputMode="email" placeholder="Ingresa tu correo" autoCapitalize="none" autoComplete="email" {...reg('correo')} />}
        </Field>
        <Field label="Celular" error={errors.celular?.message}>
          {(a) => <DigitsInput {...a} icon={Smartphone} type="tel" placeholder="Ingresa tu número de celular" maxLength={9} autoComplete="tel-national" {...reg('celular')} />}
        </Field>
        <Field label="Contraseña" error={errors.password?.message}>
          {(a) => <PasswordInput {...a} placeholder="Crea una contraseña" autoComplete="new-password" {...reg('password')} />}
        </Field>
        <Field label="Confirmar contraseña" error={errors.confirmar?.message}>
          {(a) => <PasswordInput {...a} placeholder="Confirma tu contraseña" autoComplete="new-password" {...reg('confirmar')} />}
        </Field>

        <Captcha key={captchaKey} error={errors.captcha?.message} onToken={(t) => form.setValue('captcha', t ?? '', { shouldValidate: form.formState.isSubmitted })} />
        <AceptarTerminos error={errors.terminos?.message} {...reg('terminos')} />

        <Button type="submit" loading={isSubmitting} className="h-14 text-lg">
          Crear cuenta
        </Button>
      </form>

      <Link to="/registro" className="mt-3 flex h-11 items-center justify-center text-[15px] font-semibold text-link">
        Volver
      </Link>
    </AuthLayout>
  )
}
