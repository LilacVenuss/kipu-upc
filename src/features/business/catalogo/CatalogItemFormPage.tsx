import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarClock, CalendarRange, Check, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { z } from 'zod'
import type { ItemCatalogo, ItemCatalogoInput, ModalidadCredito, TipoItem } from '@/models'
import { useEliminarItem, useGuardarItem, useItem } from '@/services/queries'
import { QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { cn } from '@/shared/lib/cn'
import { applyApiError, entero, montoPositivo, padMoney, requerido } from '@/shared/lib/forms'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { SectionTitle } from '@/shared/ui/Card'
import { Field, ImagePicker, MoneyInput, SegmentedControl, StepperInput, Switch, TextInput } from '@/shared/ui/inputs'
import { Skeleton } from '@/shared/ui/Skeleton'
import { toast } from '@/shared/ui/Toast'

const opcional = z.string().trim()

const schema = z
  .object({
    tipo: z.enum(['PRODUCTO', 'SERVICIO']),
    imagenUrl: z.string().optional(),
    nombre: requerido(),
    descripcion: opcional,
    marca: opcional,
    proveedor: opcional,
    unidadMedida: opcional,
    precioContado: montoPositivo,
    precioCredito: montoPositivo,
    stock: opcional,
    modalidades: z.array(z.enum(['AL_CORTE', 'EN_MESES'])).min(1, 'Elige al menos una'),
    activo: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.tipo !== 'PRODUCTO') return
    if (!v.unidadMedida) ctx.addIssue({ code: 'custom', path: ['unidadMedida'], message: 'Obligatorio' })
    const r = entero(0, 'Debe ser 0 o más').safeParse(v.stock)
    if (!r.success) ctx.addIssue({ code: 'custom', path: ['stock'], message: r.error.issues[0]!.message })
  })

type Values = z.infer<typeof schema>

const MODALIDADES: { value: ModalidadCredito; label: string; icon: typeof CalendarClock }[] = [
  { value: 'AL_CORTE', label: 'Pago al corte', icon: CalendarClock },
  { value: 'EN_MESES', label: 'Pago en meses', icon: CalendarRange },
]

function toValues(tipo: TipoItem, item?: ItemCatalogo): Values {
  return {
    tipo: item?.tipo ?? tipo,
    imagenUrl: item?.imagenUrl,
    nombre: item?.nombre ?? '',
    descripcion: item?.descripcion ?? '',
    marca: item?.tipo === 'PRODUCTO' ? item.marca ?? '' : '',
    proveedor: item?.proveedor ?? '',
    unidadMedida: item?.tipo === 'PRODUCTO' ? item.unidadMedida : '',
    precioContado: item?.precioContado ?? '',
    precioCredito: item?.precioCredito ?? '',
    stock: item?.tipo === 'PRODUCTO' ? String(item.stock) : '',
    modalidades: item?.modalidades ?? ['AL_CORTE'],
    activo: item ? item.estado === 'ACTIVO' : true,
  }
}

function toInput(v: Values): ItemCatalogoInput {
  const base = {
    imagenUrl: v.imagenUrl,
    nombre: v.nombre,
    descripcion: v.descripcion || undefined,
    proveedor: v.proveedor || undefined,
    precioContado: padMoney(v.precioContado),
    precioCredito: padMoney(v.precioCredito),
    modalidades: v.modalidades,
    estado: v.activo ? ('ACTIVO' as const) : ('INACTIVO' as const),
  }
  return v.tipo === 'PRODUCTO'
    ? { ...base, tipo: 'PRODUCTO', marca: v.marca || undefined, unidadMedida: v.unidadMedida, stock: Number(v.stock) }
    : { ...base, tipo: 'SERVICIO' }
}

const FORM_ID = 'item-form'

function ItemForm({ item, tipoInicial, guardar }: { item?: ItemCatalogo; tipoInicial: TipoItem; guardar: ReturnType<typeof useGuardarItem> }) {
  const navigate = useNavigate()
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: toValues(tipoInicial, item) })
  const { errors } = form.formState
  const reg = form.register
  const tipo = form.watch('tipo')
  const esProducto = tipo === 'PRODUCTO'

  const submit = form.handleSubmit(async (v) => {
    try {
      await guardar.mutateAsync(toInput(v))
      toast.success(item ? 'Cambios guardados' : esProducto ? 'Producto registrado' : 'Servicio registrado')
      navigate(`/negocio/catalogo?tipo=${v.tipo}`, { replace: true })
    } catch (e) {
      applyApiError(e, form.setError)
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className="space-y-5">
      {!item && (
        <Controller
          control={form.control}
          name="tipo"
          render={({ field }) => (
            <SegmentedControl
              label="Tipo"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'PRODUCTO', label: 'Producto' },
                { value: 'SERVICIO', label: 'Servicio' },
              ]}
            />
          )}
        />
      )}

      {/* La imagen se elige al registrar; al editar no se muestra */}
      {!item && <Controller control={form.control} name="imagenUrl" render={({ field }) => <ImagePicker value={field.value} onChange={field.onChange} />} />}

      <Field label="Nombre" error={errors.nombre?.message}>
        {(a) => <TextInput {...a} {...reg('nombre')} />}
      </Field>
      <Field label="Descripción" optional error={errors.descripcion?.message}>
        {(a) => <TextInput {...a} {...reg('descripcion')} />}
      </Field>
      {esProducto && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Marca" optional error={errors.marca?.message}>
            {(a) => <TextInput {...a} {...reg('marca')} />}
          </Field>
          <Field label="Unidad" info="Unidad de medida. Ej: Bolsa 1 kg, Unidad, Litro." error={errors.unidadMedida?.message}>
            {(a) => <TextInput {...a} list="unidades" {...reg('unidadMedida')} />}
          </Field>
          <datalist id="unidades">
            {['Unidad', 'Kilogramo', 'Litro', 'Paquete', 'Docena', 'Caja'].map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
      )}
      <Field label="Proveedor" optional error={errors.proveedor?.message}>
        {(a) => <TextInput {...a} {...reg('proveedor')} />}
      </Field>

      <SectionTitle>Precios</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Contado" error={errors.precioContado?.message}>
          {(a) => <MoneyInput {...a} {...reg('precioContado')} />}
        </Field>
        <Field label="Crédito" info="Precio usado en compras a crédito." error={errors.precioCredito?.message}>
          {(a) => <MoneyInput {...a} {...reg('precioCredito')} />}
        </Field>
      </div>
      {esProducto && (
        <Field label="Stock actual" error={errors.stock?.message}>
          {(a) => (
            <Controller
              control={form.control}
              name="stock"
              render={({ field }) => <StepperInput {...a} label="stock" value={field.value} onChange={field.onChange} onBlur={field.onBlur} />}
            />
          )}
        </Field>
      )}

      <SectionTitle>Modalidad de crédito</SectionTitle>
      <Controller
        control={form.control}
        name="modalidades"
        render={({ field }) => (
          <div>
            <div className="grid grid-cols-2 gap-3" role="group" aria-label="Modalidad de crédito">
              {MODALIDADES.map((m) => {
                const on = field.value.includes(m.value)
                return (
                  <button
                    key={m.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => field.onChange(on ? field.value.filter((x) => x !== m.value) : [...field.value, m.value])}
                    className={cn(
                      'pressable relative flex min-h-24 flex-col items-start justify-between rounded-card p-4 text-left font-semibold ring-inset',
                      on ? 'bg-surface-soft text-kipu-dark ring-2 ring-primary-strong' : 'bg-surface text-muted ring-1 ring-line',
                    )}
                  >
                    <m.icon className="size-5.5" strokeWidth={1.75} aria-hidden />
                    {m.label}
                    {on && (
                      <span className="absolute top-3 right-3 flex size-5.5 items-center justify-center rounded-full bg-primary-strong text-white" aria-hidden>
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            {errors.modalidades && <p className="mt-1.5 px-1 text-[13px] font-medium text-danger">{errors.modalidades.message}</p>}
          </div>
        )}
      />

      <div className="flex min-h-14 items-center justify-between rounded-card bg-surface px-5 shadow-card">
        <span className="font-semibold">Activo</span>
        <Controller control={form.control} name="activo" render={({ field }) => <Switch label="Activo" checked={field.value} onChange={field.onChange} />} />
      </div>
    </form>
  )
}

export default function CatalogItemFormPage() {
  const { itemId } = useParams()
  const [params] = useSearchParams()
  const tipoInicial: TipoItem = params.get('tipo') === 'SERVICIO' ? 'SERVICIO' : 'PRODUCTO'
  const query = useItem(itemId)
  const guardar = useGuardarItem(itemId)
  const eliminar = useEliminarItem()
  const navigate = useNavigate()
  const [confirmar, setConfirmar] = useState(false)
  const editando = !!itemId

  return (
    <ScreenLayout
      title={editando ? 'Editar' : `Registrar ${tipoInicial === 'SERVICIO' ? 'servicio' : 'producto'}`}
      back={`/negocio/catalogo?tipo=${query.data?.tipo ?? tipoInicial}`}
      footer={
        <Button type="submit" form={FORM_ID} loading={guardar.isPending} disabled={editando && !query.data}>
          {editando ? 'Guardar cambios' : `Registrar ${tipoInicial === 'SERVICIO' ? 'servicio' : 'producto'}`}
        </Button>
      }
    >
      {editando ? (
        <QueryView query={query} loading={<Skeleton className="h-96 rounded-card" />}>
          {(item) => (
            <>
              <ItemForm item={item} tipoInicial={item.tipo} guardar={guardar} />
              <div className="mt-6">
                <Button variant="danger" icon={Trash2} onClick={() => setConfirmar(true)}>
                  {item.tipo === 'PRODUCTO' ? 'Eliminar producto' : 'Eliminar servicio'}
                </Button>
              </div>
              <ConfirmDialog
                open={confirmar}
                onClose={() => setConfirmar(false)}
                title={`¿Seguro que quieres eliminar ${item.nombre}?`}
                confirmLabel="Eliminar"
                icon={<Trash2 className="size-6 text-danger" strokeWidth={2} aria-hidden />}
                loading={eliminar.isPending}
                tone="danger"
                onConfirm={async () => {
                  try {
                    await eliminar.mutateAsync(item.id)
                    setConfirmar(false)
                    toast.success(item.tipo === 'PRODUCTO' ? 'Producto eliminado' : 'Servicio eliminado')
                    navigate(`/negocio/catalogo?tipo=${item.tipo}`, { replace: true })
                  } catch (e) {
                    applyApiError(e)
                  }
                }}
              />
            </>
          )}
        </QueryView>
      ) : (
        <ItemForm tipoInicial={tipoInicial} guardar={guardar} />
      )}
    </ScreenLayout>
  )
}
