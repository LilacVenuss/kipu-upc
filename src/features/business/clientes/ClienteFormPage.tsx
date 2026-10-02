import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useCompraDraft } from '@/app/stores/compraDraft'
import { z } from 'zod'
import type { Cliente, ClienteInput } from '@/models'
import { api } from '@/services'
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

function schemaFor() {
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
      tipoTasaMoratoria: z.enum(['NOMINAL', 'EFECTIVA']),
      periodoTasaMoratoria: z.enum(['ANUAL', 'MENSUAL']),
      capitalizacionMoratoria: z.enum(['DIARIA', 'MENSUAL']),
      tasaMoratoria: tasaPositiva,
      limiteCredito: montoPositivo,
      maxMeses: entero(1, 'Mínimo 1 mes'),
      diaCorte: requerido(),
      diaPago: requerido(),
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
    tipoTasaMoratoria: k?.tipoTasaMoratoria ?? 'EFECTIVA',
    periodoTasaMoratoria: k?.periodoTasaMoratoria ?? 'ANUAL',
    capitalizacionMoratoria: k?.capitalizacionMoratoria ?? 'MENSUAL',
    tasaMoratoria: k?.tasaMoratoria ?? '',
    limiteCredito: k?.limiteCredito ?? '',
    maxMeses: k ? String(k.maxMeses) : '',
    diaCorte: k ? String(k.diaCorte) : '',
    diaPago: k ? String(k.diaPago) : '',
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
    condiciones: {
      moneda: v.moneda,
      tipoTasa: v.tipoTasa,
      periodoTasa: v.periodoTasa,
      capitalizacion: v.tipoTasa === 'NOMINAL' ? v.capitalizacion : undefined,
      tasa: padRate(v.tasa),
      tipoTasaMoratoria: v.tipoTasaMoratoria,
      periodoTasaMoratoria: v.periodoTasaMoratoria,
      capitalizacionMoratoria: v.tipoTasaMoratoria === 'NOMINAL' ? v.capitalizacionMoratoria : undefined,
      tasaMoratoria: padRate(v.tasaMoratoria),
      limiteCredito: padMoney(v.limiteCredito),
      maxMeses: Number(v.maxMeses),
      diaCorte: Number(v.diaCorte),
      diaPago: Number(v.diaPago),
    },
  }
}

const FORM_ID = 'cliente-form'

interface CamposTasa {
  tipo: 'tipoTasa' | 'tipoTasaMoratoria'
  periodo: 'periodoTasa' | 'periodoTasaMoratoria'
  capitalizacion: 'capitalizacion' | 'capitalizacionMoratoria'
  tasa: 'tasa' | 'tasaMoratoria'
}

/** Tipo, período, capitalización (si es nominal) y valor de una tasa. Se usa para la de interés y la moratoria. */
function TasaFields({ form, titulo, info, campos }: { form: UseFormReturn<Values>; titulo: string; info: string; campos: CamposTasa }) {
  const { errors } = form.formState
  const tipo = useWatch({ control: form.control, name: campos.tipo })
  return (
    <fieldset className="space-y-4 rounded-card bg-surface-soft p-4">
      <legend className="sr-only">{titulo}</legend>
      <p aria-hidden className="text-[15px] font-bold text-text">
        {titulo}
      </p>
      <Controller
        control={form.control}
        name={campos.tipo}
        render={({ field }) => (
          <SegmentedControl
            label={`Tipo de ${titulo.toLowerCase()}`}
            value={field.value}
            onChange={field.onChange}
            options={[
              { value: 'EFECTIVA', label: 'Efectiva' },
              { value: 'NOMINAL', label: 'Nominal' },
            ]}
          />
        )}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Período" info="Período al que corresponde la tasa." error={errors[campos.periodo]?.message}>
          {(a) => (
            <SelectInput {...a} {...form.register(campos.periodo)}>
              <option value="ANUAL">Anual</option>
              <option value="MENSUAL">Mensual</option>
            </SelectInput>
          )}
        </Field>
        {tipo === 'NOMINAL' && (
          <Field label="Capitalización" info="Cada cuánto se capitaliza la tasa nominal." error={errors[campos.capitalizacion]?.message}>
            {(a) => (
              <SelectInput {...a} {...form.register(campos.capitalizacion)}>
                <option value="DIARIA">Diaria</option>
                <option value="MENSUAL">Mensual</option>
              </SelectInput>
            )}
          </Field>
        )}
      </div>
      <Field label="Tasa" info={info} error={errors[campos.tasa]?.message}>
        {(a) => <RateInput {...a} {...form.register(campos.tasa)} />}
      </Field>
    </fieldset>
  )
}

function ClienteForm({ cliente, guardar }: { cliente?: Cliente; guardar: ReturnType<typeof useGuardarCliente> }) {
  const navigate = useNavigate()
  const desdeCompra = useDesdeCompra() && !cliente
  const setClienteNuevo = useCompraDraft((s) => s.setClienteNuevo)
  // Si vuelve a "Nuevo cliente" en la misma compra, el formulario conserva lo que ya llenó
  const pendiente = useCompraDraft((s) => (s.clienteNuevo ? s.cliente : null))
  const form = useForm<Values>({
    resolver: zodResolver(schemaFor()),
    mode: 'onTouched',
    defaultValues: toValues(cliente ?? (desdeCompra ? pendiente ?? undefined : undefined)),
  })
  const { errors } = form.formState
  const reg = form.register
  const moneda = form.watch('moneda')

  const submit = form.handleSubmit(async (v) => {
    try {
      // Desde "Registrar compra" no se guarda nada: el cliente se crea junto con la compra al registrarla
      if (desdeCompra) {
        const repetido = (await api.clientes.list(v.documento)).some((c) => c.documento === v.documento)
        if (repetido) {
          form.setError('documento', { message: 'Este documento ya es cliente de la tienda; elígelo en la lista' })
          return
        }
        setClienteNuevo(toInput(v))
        navigate('/negocio/compra/items', { replace: true })
        return
      }
      const c = await guardar.mutateAsync(toInput(v))
      toast.success(cliente ? 'Cambios guardados' : 'Cliente registrado')
      navigate(`/negocio/clientes/${c.id}`, { replace: true })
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
      <Field label="Documento" info="Con este DNI el cliente ve su deuda al registrarse en Kipu." error={errors.documento?.message}>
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

      <TasaFields
        form={form}
        titulo="Tasa de interés"
        info="Interés compensatorio. Se guarda con 7 decimales como mínimo."
        campos={{ tipo: 'tipoTasa', periodo: 'periodoTasa', capitalizacion: 'capitalizacion', tasa: 'tasa' }}
      />
      <TasaFields
        form={form}
        titulo="Tasa moratoria"
        info="Se aplica a los días de atraso después de la fecha de pago."
        campos={{ tipo: 'tipoTasaMoratoria', periodo: 'periodoTasaMoratoria', capitalizacion: 'capitalizacionMoratoria', tasa: 'tasaMoratoria' }}
      />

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
    </form>
  )
}

/** Abierto con "Nuevo cliente" dentro de Registrar compra */
function useDesdeCompra() {
  return (useLocation().state as { desdeCompra?: boolean } | null)?.desdeCompra === true
}

export default function ClienteFormPage() {
  const { clienteId } = useParams()
  const query = useCliente(clienteId)
  const guardar = useGuardarCliente(clienteId)
  const editando = !!clienteId
  const desdeCompra = useDesdeCompra() && !editando

  return (
    <ScreenLayout
      title={editando ? 'Editar cliente' : desdeCompra ? 'Nuevo cliente' : 'Registrar cliente'}
      back={editando ? `/negocio/clientes/${clienteId}` : desdeCompra ? '/negocio/compra/cliente' : '/negocio/clientes'}
      footer={
        <div className="space-y-2">
          {desdeCompra && <p className="px-1 text-center text-sm text-muted">Se guardará al registrar la compra.</p>}
          <Button type="submit" form={FORM_ID} loading={guardar.isPending} disabled={editando && !query.data}>
            {editando ? 'Guardar cambios' : desdeCompra ? 'Continuar con la compra' : 'Registrar cliente'}
          </Button>
        </div>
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
