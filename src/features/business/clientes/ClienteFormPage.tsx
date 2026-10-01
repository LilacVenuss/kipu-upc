import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { z } from 'zod'
import type { Cliente, ClienteInput } from '@/models'
import { useCliente, useGuardarCliente } from '@/services/queries'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { applyApiError, EDAD_MINIMA, entero, fechaNacimiento, haceAnios, montoPositivo, padMoney, padRate, requerido, tasaPositiva } from '@/shared/lib/forms'
import { monedaSimbolo } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { SectionTitle } from '@/shared/ui/Card'
import { Field, MoneyInput, RateInput, SegmentedControl, SelectInput, TextInput } from '@/shared/ui/inputs'
import { Skeleton } from '@/shared/ui/Skeleton'
import { toast } from '@/shared/ui/Toast'

const opcional = z.string().trim()
const DIAS = Array.from({ length: 28 }, (_, i) => i + 1)

function schemaFor(creando: boolean) {
  return z
    .object({
      nombres: requerido('Ingresa los nombres'),
      apellidos: requerido('Ingresa los apellidos'),
      fechaNacimiento: fechaNacimiento(),
      documento: requerido().regex(/^\d{8,12}$/, 'Documento de 8 a 12 dígitos'),
      telefono: opcional.refine((v) => v === '' || /^\d{6,12}$/.test(v), 'Teléfono no válido'),
      direccion: opcional,
      moneda: z.enum(['PEN', 'USD']),
      tipoTasa: z.enum(['NOMINAL', 'EFECTIVA']),
      periodoTasa: z.enum(['ANUAL', 'MENSUAL']),
      capitalizacion: z.enum(['DIARIA', 'MENSUAL']),
      tasa: tasaPositiva,
      tasaMoratoria: tasaPositiva,
      limiteCredito: montoPositivo,
      maxMeses: entero(1, 'Mínimo 1 mes'),
      diaCorte: requerido(),
      diaPago: requerido(),
      passwordAcceso: creando ? requerido('Ingresa una contraseña').min(6, 'Mínimo 6 caracteres') : opcional,
    })
    .refine((v) => v.diaCorte !== v.diaPago, { path: ['diaPago'], message: 'Debe ser distinto al día de corte' })
}

type Values = z.infer<ReturnType<typeof schemaFor>>

function toValues(c?: Cliente): Values {
  const k = c?.condiciones
  return {
    nombres: c?.nombres ?? '',
    apellidos: c?.apellidos ?? '',
    fechaNacimiento: c?.fechaNacimiento ?? '',
    documento: c?.documento ?? '',
    telefono: c?.telefono ?? '',
    direccion: c?.direccion ?? '',
    moneda: k?.moneda ?? 'PEN',
    tipoTasa: k?.tipoTasa ?? 'EFECTIVA',
    periodoTasa: k?.periodoTasa ?? 'ANUAL',
    capitalizacion: k?.capitalizacion ?? 'MENSUAL',
    tasa: k?.tasa ?? '',
    tasaMoratoria: k?.tasaMoratoria ?? '',
    limiteCredito: k?.limiteCredito ?? '',
    maxMeses: k ? String(k.maxMeses) : '',
    diaCorte: k ? String(k.diaCorte) : '',
    diaPago: k ? String(k.diaPago) : '',
    passwordAcceso: '',
  }
}

function toInput(v: Values): ClienteInput {
  return {
    nombres: v.nombres,
    apellidos: v.apellidos,
    fechaNacimiento: v.fechaNacimiento,
    documento: v.documento,
    telefono: v.telefono || undefined,
    direccion: v.direccion || undefined,
    passwordAcceso: v.passwordAcceso || undefined,
    condiciones: {
      moneda: v.moneda,
      tipoTasa: v.tipoTasa,
      periodoTasa: v.periodoTasa,
      capitalizacion: v.tipoTasa === 'NOMINAL' ? v.capitalizacion : undefined,
      tasa: padRate(v.tasa),
      tasaMoratoria: padRate(v.tasaMoratoria),
      limiteCredito: padMoney(v.limiteCredito),
      maxMeses: Number(v.maxMeses),
      diaCorte: Number(v.diaCorte),
      diaPago: Number(v.diaPago),
    },
  }
}

const FORM_ID = 'cliente-form'

function ClienteForm({ cliente, guardar }: { cliente?: Cliente; guardar: ReturnType<typeof useGuardarCliente> }) {
  const navigate = useNavigate()
  const desdeCompra = (useLocation().state as { desdeCompra?: boolean } | null)?.desdeCompra === true
  const setClienteCompra = useCompraDraft((s) => s.setCliente)
  const form = useForm<Values>({ resolver: zodResolver(schemaFor(!cliente)), mode: 'onTouched', defaultValues: toValues(cliente) })
  const { errors } = form.formState
  const reg = form.register
  const tipoTasa = form.watch('tipoTasa')
  const moneda = form.watch('moneda')

  const submit = form.handleSubmit(async (v) => {
    try {
      const c = await guardar.mutateAsync(toInput(v))
      toast.success(cliente ? 'Cambios guardados' : 'Cliente registrado')
      // Registrado desde "Registrar compra": vuelve a la compra con el cliente ya elegido
      if (desdeCompra) {
        setClienteCompra(c)
        navigate('/negocio/compra/items', { replace: true })
      } else navigate(`/negocio/clientes/${c.id}`, { replace: true })
    } catch (e) {
      applyApiError(e, form.setError)
    }
  })

  const dias = (
    <>
      <option value="" disabled>
        Día
      </option>
      {DIAS.map((d) => (
        <option key={d} value={d}>
          Día {d}
        </option>
      ))}
    </>
  )

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className="space-y-5">
      <SectionTitle>Datos generales</SectionTitle>
      <Field label="Nombres" error={errors.nombres?.message}>
        {(a) => <TextInput {...a} autoComplete="given-name" {...reg('nombres')} />}
      </Field>
      <Field label="Apellidos" error={errors.apellidos?.message}>
        {(a) => <TextInput {...a} autoComplete="family-name" {...reg('apellidos')} />}
      </Field>
      <Field label="Fecha de nacimiento" info={`Debe ser mayor de ${EDAD_MINIMA} años.`} error={errors.fechaNacimiento?.message}>
        {(a) => <TextInput {...a} type="date" min="1900-01-01" max={haceAnios(EDAD_MINIMA)} {...reg('fechaNacimiento')} />}
      </Field>
      <Field label="Documento" error={errors.documento?.message}>
        {(a) => <TextInput {...a} inputMode="numeric" maxLength={12} className="num" disabled={!!cliente} {...reg('documento')} />}
      </Field>
      <Field label="Teléfono" optional error={errors.telefono?.message}>
        {(a) => <TextInput {...a} type="tel" inputMode="tel" autoComplete="tel" {...reg('telefono')} />}
      </Field>
      <Field label="Dirección" optional error={errors.direccion?.message}>
        {(a) => <TextInput {...a} autoComplete="street-address" {...reg('direccion')} />}
      </Field>

      <SectionTitle>Condiciones financieras</SectionTitle>
      <Field label="Moneda" error={errors.moneda?.message}>
        {(a) => (
          <SelectInput {...a} {...reg('moneda')}>
            <option value="PEN">Soles (S/)</option>
            <option value="USD">Dólares (US$)</option>
          </SelectInput>
        )}
      </Field>

      <div className="space-y-1.5">
        <p className="px-1 text-sm font-semibold">Tipo de tasa</p>
        <Controller
          control={form.control}
          name="tipoTasa"
          render={({ field }) => (
            <SegmentedControl
              label="Tipo de tasa"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'EFECTIVA', label: 'Efectiva' },
                { value: 'NOMINAL', label: 'Nominal' },
              ]}
            />
          )}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Período" info="Período al que corresponde la tasa." error={errors.periodoTasa?.message}>
          {(a) => (
            <SelectInput {...a} {...reg('periodoTasa')}>
              <option value="ANUAL">Anual</option>
              <option value="MENSUAL">Mensual</option>
            </SelectInput>
          )}
        </Field>
        {tipoTasa === 'NOMINAL' && (
          <Field label="Capitalización" info="Cada cuánto se capitaliza la tasa nominal." error={errors.capitalizacion?.message}>
            {(a) => (
              <SelectInput {...a} {...reg('capitalizacion')}>
                <option value="DIARIA">Diaria</option>
                <option value="MENSUAL">Mensual</option>
              </SelectInput>
            )}
          </Field>
        )}
      </div>

      <Field label="Tasa de interés" info="Interés compensatorio. Se guarda con 7 decimales como mínimo." error={errors.tasa?.message}>
        {(a) => <RateInput {...a} {...reg('tasa')} />}
      </Field>
      <Field label="Tasa moratoria" info="Se aplica a los días de atraso después de la fecha de pago." error={errors.tasaMoratoria?.message}>
        {(a) => <RateInput {...a} {...reg('tasaMoratoria')} />}
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Límite de crédito" info="Deuda máxima permitida. Ninguna compra puede superarlo." error={errors.limiteCredito?.message}>
          {(a) => <MoneyInput {...a} simbolo={monedaSimbolo(moneda)} {...reg('limiteCredito')} />}
        </Field>
        <Field label="Máx. meses" info="Plazo máximo para compras en meses." error={errors.maxMeses?.message}>
          {(a) => <TextInput {...a} inputMode="numeric" className="num" {...reg('maxMeses')} />}
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha de corte" info="Día del mes en que se cierra el ciclo de compras." error={errors.diaCorte?.message}>
          {(a) => (
            <SelectInput {...a} {...reg('diaCorte')}>
              {dias}
            </SelectInput>
          )}
        </Field>
        <Field label="Fecha de pago" info="Día del mes límite para pagar sin mora." error={errors.diaPago?.message}>
          {(a) => (
            <SelectInput {...a} {...reg('diaPago')}>
              {dias}
            </SelectInput>
          )}
        </Field>
      </div>

      {!cliente && (
        <>
          <SectionTitle>Acceso de consulta</SectionTitle>
          <Field label="Contraseña" info="El cliente ingresa con su documento y esta contraseña." error={errors.passwordAcceso?.message}>
            {(a) => <TextInput {...a} type="password" autoComplete="new-password" {...reg('passwordAcceso')} />}
          </Field>
        </>
      )}
    </form>
  )
}

export default function ClienteFormPage() {
  const { clienteId } = useParams()
  const query = useCliente(clienteId)
  const guardar = useGuardarCliente(clienteId)
  const editando = !!clienteId

  return (
    <ScreenLayout
      title={editando ? 'Editar cliente' : 'Registrar cliente'}
      back={editando ? `/negocio/clientes/${clienteId}` : '/negocio/clientes'}
      footer={
        <Button type="submit" form={FORM_ID} loading={guardar.isPending} disabled={editando && !query.data}>
          {editando ? 'Guardar cambios' : 'Registrar'}
        </Button>
      }
    >
      {editando ? (
        <QueryView query={query} loading={<Skeleton className="h-96 rounded-card" />}>
          {(c) => <ClienteForm cliente={c} guardar={guardar} />}
        </QueryView>
      ) : (
        <ClienteForm guardar={guardar} />
      )}
    </ScreenLayout>
  )
}
