import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import type { Credenciales, Tienda, TiendaInput } from '@/models'
import { applyApiError, requerido } from '@/shared/lib/forms'
import { CIUDADES, DISTRITOS_LIMA } from '@/shared/lib/ubicaciones'
import { SectionTitle } from '@/shared/ui/Card'
import { Field, SelectInput, TextInput } from '@/shared/ui/inputs'

export const RUBROS = ['Supermercado', 'Frutería', 'Carnicería', 'Pollería', 'Pescadería', 'Panadería', 'Bodega', 'Bazar', 'Licorería', 'Peluquería', 'Spa', 'Otro']

const opcional = z.string().trim()

function schemaFor(modo: 'crear' | 'editar') {
  return z
    .object({
      nombre: requerido(),
      rubro: requerido('Elige un rubro'),
      ruc: opcional.refine((v) => v === '' || /^\d{11}$/.test(v), 'RUC de 11 dígitos'),
      correo: opcional.refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Correo no válido'),
      ciudad: opcional,
      distrito: opcional,
      direccion: opcional,
      telefono: opcional.refine((v) => v === '' || /^\d{6,12}$/.test(v), 'Teléfono no válido'),
      usuario: requerido('Ingresa el DNI').regex(/^\d{8}$/, 'DNI de 8 dígitos'),
      password: modo === 'crear' ? requerido('Ingresa una contraseña').min(6, 'Mínimo 6 caracteres') : opcional,
    })
    .refine((v) => v.password === '' || v.password.length >= 6, { path: ['password'], message: 'Mínimo 6 caracteres' })
}

type Values = z.infer<ReturnType<typeof schemaFor>>

export interface TiendaFormResult {
  tienda: TiendaInput
  credenciales?: Credenciales
}

export const TIENDA_FORM_ID = 'tienda-form'

/** Formulario compartido por Registrar tienda y Detalle/editar tienda. */
export function TiendaForm({ modo, inicial, onSubmit }: { modo: 'crear' | 'editar'; inicial?: Tienda; onSubmit: (r: TiendaFormResult) => Promise<unknown> }) {
  const form = useForm<Values>({
    resolver: zodResolver(schemaFor(modo)),
    mode: 'onTouched',
    defaultValues: {
      nombre: inicial?.nombre ?? '',
      rubro: inicial?.rubro ?? '',
      ruc: inicial?.ruc ?? '',
      correo: inicial?.correo ?? '',
      ciudad: inicial?.ciudad ?? '',
      distrito: inicial?.distrito ?? '',
      direccion: inicial?.direccion ?? '',
      telefono: inicial?.telefono ?? '',
      usuario: inicial?.adminUsuario ?? '',
      password: '',
    },
  })
  const { errors } = form.formState
  const reg = form.register
  // En Lima el distrito se elige de la lista; en otras ciudades se escribe
  const esLima = useWatch({ control: form.control, name: 'ciudad' }) === 'Lima'
  const ciudad = reg('ciudad')

  const submit = form.handleSubmit(async (v) => {
    const tienda: TiendaInput = {
      nombre: v.nombre,
      rubro: v.rubro,
      ruc: v.ruc || undefined,
      correo: v.correo || undefined,
      ciudad: v.ciudad || undefined,
      distrito: v.distrito || undefined,
      direccion: v.direccion || undefined,
      telefono: v.telefono || undefined,
    }
    const cambiaCred = modo === 'crear' || v.password !== '' || v.usuario !== inicial?.adminUsuario
    if (cambiaCred && v.password === '') {
      form.setError('password', { message: 'Ingresa una contraseña' }, { shouldFocus: true })
      return
    }
    try {
      await onSubmit({ tienda, credenciales: cambiaCred ? { usuario: v.usuario, password: v.password } : undefined })
    } catch (e) {
      applyApiError(e, form.setError)
    }
  })

  return (
    <form id={TIENDA_FORM_ID} onSubmit={submit} noValidate className="space-y-5">
      <SectionTitle>Tienda</SectionTitle>
      <Field label="Nombre" error={errors.nombre?.message}>
        {(a) => <TextInput {...a} autoComplete="organization" {...reg('nombre')} />}
      </Field>
      <Field label="Rubro" error={errors.rubro?.message}>
        {(a) => (
          <SelectInput {...a} {...reg('rubro')}>
            <option value="" disabled>
              Elegir
            </option>
            {RUBROS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </SelectInput>
        )}
      </Field>
      <Field label="RUC" optional error={errors.ruc?.message}>
        {(a) => <TextInput {...a} inputMode="numeric" maxLength={11} {...reg('ruc')} />}
      </Field>
      <Field label="Correo" optional error={errors.correo?.message}>
        {(a) => <TextInput {...a} type="email" inputMode="email" autoCapitalize="none" autoComplete="email" {...reg('correo')} />}
      </Field>
      <Field label="Ciudad" optional error={errors.ciudad?.message}>
        {(a) => (
          <SelectInput
            {...a}
            {...ciudad}
            onChange={(e) => {
              // El distrito depende de la ciudad: se limpia al cambiarla
              form.setValue('distrito', '')
              return ciudad.onChange(e)
            }}
          >
            <option value="">Sin ciudad</option>
            {CIUDADES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectInput>
        )}
      </Field>
      <Field label="Distrito" optional error={errors.distrito?.message}>
        {(a) =>
          esLima ? (
            <SelectInput {...a} {...reg('distrito')}>
              <option value="">Sin distrito</option>
              {DISTRITOS_LIMA.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </SelectInput>
          ) : (
            <TextInput {...a} autoComplete="address-level3" {...reg('distrito')} />
          )
        }
      </Field>
      <Field label="Dirección" optional error={errors.direccion?.message}>
        {(a) => <TextInput {...a} autoComplete="street-address" {...reg('direccion')} />}
      </Field>
      <Field label="Teléfono" optional error={errors.telefono?.message}>
        {(a) => <TextInput {...a} type="tel" inputMode="tel" autoComplete="tel" {...reg('telefono')} />}
      </Field>

      <SectionTitle>Acceso del administrador</SectionTitle>
      <Field label="DNI" info="Con este DNI ingresa el administrador del negocio." error={errors.usuario?.message}>
        {(a) => <TextInput {...a} inputMode="numeric" maxLength={8} autoComplete="off" {...reg('usuario')} />}
      </Field>
      <Field
        label={modo === 'crear' ? 'Contraseña' : 'Nueva contraseña'}
        optional={modo === 'editar'}
        info={
          modo === 'editar'
            ? 'Déjala vacía para mantener la actual. Es la única contraseña de esa persona: también cambia la de su cuenta de cliente.'
            : 'Si el DNI ya tiene cuenta en Kipu, conserva la contraseña que ya tiene.'
        }
        error={errors.password?.message}
      >
        {(a) => <TextInput {...a} type="password" autoComplete="new-password" {...reg('password')} />}
      </Field>
    </form>
  )
}
