import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, CircleCheck, FileText, IdCard, LayoutGrid, Mail, MapPin, Map as MapIcon, Smartphone, Store, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { RUBROS } from '@/features/system-admin/TiendaForm'
import { useEnviarPostulacion } from '@/services/queries'
import { applyApiError, requerido } from '@/shared/lib/forms'
import { CIUDADES, DISTRITOS_LIMA } from '@/shared/lib/ubicaciones'
import { Button } from '@/shared/ui/Button'
import { NoticeDialog } from '@/shared/ui/ConfirmDialog'
import { Field } from '@/shared/ui/inputs'
import { AceptarTerminos } from './AceptarTerminos'
import { AuthHeading, AuthLayout, Captcha, DigitsInput, IconInput, IconSelect, PasswordInput } from './AuthLayout'
import { apellidos, captcha, celular, terminos, correo, dni, nombres, password, rucOpcional } from './registro-schemas'

const schema = z.object({
  nombres,
  apellidos,
  dni,
  correo,
  celular,
  negocio: requerido('Ingresa el nombre de tu negocio'),
  ruc: rucOpcional,
  rubro: requerido('Selecciona un rubro'),
  ciudad: requerido('Selecciona tu ciudad'),
  distrito: requerido('Indica tu distrito'),
  direccion: requerido('Ingresa la dirección de tu negocio'),
  password,
  captcha,
  terminos,
})
type Values = z.infer<typeof schema>

/** Solicitud de registro de negocio: la valida el administrador del sistema. */
export default function RegistroNegocioPage() {
  const navigate = useNavigate()
  const [enviada, setEnviada] = useState(false)
  const enviar = useEnviarPostulacion()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      nombres: '',
      apellidos: '',
      dni: '',
      correo: '',
      celular: '',
      negocio: '',
      ruc: '',
      rubro: '',
      ciudad: '',
      distrito: '',
      direccion: '',
      password: '',
      captcha: '',
      terminos: false,
    },
  })
  const { errors } = form.formState
  const reg = form.register
  // Cambiar la key vuelve a montar el captcha: el token anterior ya no sirve
  const [captchaKey, setCaptchaKey] = useState(0)
  const nuevoCaptcha = () => {
    form.setValue('captcha', '')
    setCaptchaKey((k) => k + 1)
  }
  // En Lima se elige el distrito de la lista; en otras ciudades se escribe
  const esLima = useWatch({ control: form.control, name: 'ciudad' }) === 'Lima'
  const ciudad = reg('ciudad')

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await enviar.mutateAsync(v)
      setEnviada(true)
    } catch (e) {
      applyApiError(e, form.setError)
      // El token ya se usó: se pide uno nuevo para el siguiente intento
      nuevoCaptcha()
    }
  })

  return (
    <AuthLayout title="Registrar mi negocio" art={{ src: '/registro-negocio.webp', width: 426, height: 158 }} back="/registro">
      <AuthHeading title="Registrar mi negocio" subtitle="Tu solicitud será validada por el administrador" />

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <Field label="Nombres del responsable" error={errors.nombres?.message}>
          {(a) => <IconInput {...a} icon={UserRound} placeholder="Ingresa tus nombres" autoComplete="given-name" {...reg('nombres')} />}
        </Field>
        <Field label="Apellidos del responsable" error={errors.apellidos?.message}>
          {(a) => <IconInput {...a} icon={UserRound} placeholder="Ingresa tus apellidos" autoComplete="family-name" {...reg('apellidos')} />}
        </Field>
        <Field label="DNI" info="Con este DNI ingresarás como negocio y como cliente. Si ya eres cliente de Kipu, usa el mismo." error={errors.dni?.message}>
          {(a) => <DigitsInput {...a} icon={IdCard} placeholder="Ingresa tu DNI" maxLength={8} autoComplete="off" {...reg('dni')} />}
        </Field>
        <Field label="Correo" info="Aquí te avisaremos cuando tu negocio sea aprobado y podrás recuperar tu contraseña. No puede estar registrado con otro DNI." error={errors.correo?.message}>
          {(a) => <IconInput {...a} icon={Mail} type="email" inputMode="email" placeholder="Ingresa tu correo" autoCapitalize="none" autoComplete="email" {...reg('correo')} />}
        </Field>
        <Field label="Celular" error={errors.celular?.message}>
          {(a) => <DigitsInput {...a} icon={Smartphone} type="tel" placeholder="Ingresa tu número de celular" maxLength={9} autoComplete="tel-national" {...reg('celular')} />}
        </Field>
        <Field label="Nombre del negocio" error={errors.negocio?.message}>
          {(a) => <IconInput {...a} icon={Store} placeholder="Ingresa el nombre de tu negocio" autoComplete="organization" {...reg('negocio')} />}
        </Field>
        <Field label="RUC" optional error={errors.ruc?.message}>
          {(a) => <DigitsInput {...a} icon={FileText} placeholder="Ingresa el RUC de tu negocio" maxLength={11} autoComplete="off" {...reg('ruc')} />}
        </Field>
        <Field label="Rubro" error={errors.rubro?.message}>
          {(a) => (
            <IconSelect {...a} icon={LayoutGrid} required {...reg('rubro')}>
              <option value="" disabled>
                Selecciona un rubro
              </option>
              {RUBROS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </IconSelect>
          )}
        </Field>
        <Field label="Ciudad" error={errors.ciudad?.message}>
          {(a) => (
            <IconSelect
              {...a}
              icon={Building2}
              required
              {...ciudad}
              onChange={(e) => {
                // El distrito depende de la ciudad: se limpia al cambiarla
                form.setValue('distrito', '')
                return ciudad.onChange(e)
              }}
            >
              <option value="" disabled>
                Selecciona tu ciudad
              </option>
              {CIUDADES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </IconSelect>
          )}
        </Field>
        <Field label="Distrito" error={errors.distrito?.message}>
          {(a) =>
            esLima ? (
              <IconSelect {...a} icon={MapIcon} required {...reg('distrito')}>
                <option value="" disabled>
                  Selecciona tu distrito
                </option>
                {DISTRITOS_LIMA.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </IconSelect>
            ) : (
              <IconInput {...a} icon={MapIcon} placeholder="Ingresa tu distrito" autoComplete="address-level3" {...reg('distrito')} />
            )
          }
        </Field>
        <Field label="Dirección" error={errors.direccion?.message}>
          {(a) => <IconInput {...a} icon={MapPin} placeholder="Ingresa la dirección de tu negocio" autoComplete="street-address" {...reg('direccion')} />}
        </Field>
        <Field label="Contraseña" info="Es una sola para ingresar como negocio y como cliente. Si ya eres cliente de Kipu, ingresa tu contraseña actual." error={errors.password?.message}>
          {(a) => <PasswordInput {...a} placeholder="Crea o ingresa tu contraseña" autoComplete="new-password" {...reg('password')} />}
        </Field>

        <Captcha key={captchaKey} error={errors.captcha?.message} onToken={(t) => form.setValue('captcha', t ?? '', { shouldValidate: form.formState.isSubmitted })} />
        <AceptarTerminos error={errors.terminos?.message} {...reg('terminos')} />

        <Button type="submit" loading={enviar.isPending} className="h-14 text-lg">
          Enviar solicitud
        </Button>
      </form>

      <NoticeDialog
        open={enviada}
        onClose={() => navigate('/', { replace: true })}
        icon={<CircleCheck className="size-9" strokeWidth={2} aria-hidden />}
        title="Solicitud enviada correctamente"
        message="Revisaremos la información de tu negocio y te notificaremos por correo cuando tu cuenta haya sido aprobada."
      />
    </AuthLayout>
  )
}
