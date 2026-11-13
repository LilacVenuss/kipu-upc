import { Camera, ChevronDown, ChevronUp, Lock, Minus, Plus, Search, X } from 'lucide-react'
import { useId, useRef, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { InfoTip } from '@/shared/components/InfoTip'
import { cn } from '@/shared/lib/cn'

/* ---------- Field: label visible + ayuda (i) + error bajo el campo ---------- */

interface FieldProps {
  label: string
  info?: string
  error?: string
  optional?: boolean
  children: (a11y: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => ReactNode
  className?: string
}

export function Field({ label, info, error, optional, children, className }: FieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center gap-1.5 px-1">
        <label htmlFor={id} className="text-sm font-semibold text-text">
          {label}
          {optional && <span className="font-medium text-muted"> (opcional)</span>}
        </label>
        {info && <InfoTip label={label} text={info} />}
      </div>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? errorId : undefined })}
      {error && (
        <p id={errorId} className="px-1 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

const control =
  'h-13 w-full rounded-field bg-surface px-4 text-base text-text ring-1 ring-line ring-inset placeholder:text-muted ' +
  'transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-kipu-dark aria-invalid:ring-2 aria-invalid:ring-danger ' +
  'disabled:bg-neutral-soft disabled:text-muted'

type InputProps = InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }

export function TextInput({ className, ...rest }: InputProps) {
  return <input className={cn(control, className)} {...rest} />
}

/** Texto largo: mismo estilo que TextInput, 4 líneas y se puede agrandar. */
export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  return <textarea rows={4} className={cn(control, 'h-auto min-h-28 resize-y py-3 leading-relaxed', className)} {...rest} />
}

function Affixed({ prefix, suffix, className, ...rest }: InputProps & { prefix?: string; suffix?: string }) {
  return (
    <div className="relative">
      {prefix && <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center font-semibold text-muted">{prefix}</span>}
      <input className={cn(control, 'num', prefix && 'pl-12', suffix && 'pr-10', className)} {...rest} />
      {suffix && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center font-semibold text-muted">{suffix}</span>}
    </div>
  )
}

/** Monto con 2 decimales. Teclado decimal. */
export function MoneyInput({ simbolo = 'S/', ...rest }: InputProps & { simbolo?: string }) {
  return <Affixed prefix={simbolo} inputMode="decimal" autoComplete="off" placeholder="0.00" {...rest} />
}

/** Tasa en %, admite 7 o más decimales sin redondear. */
export function RateInput(props: InputProps) {
  return <Affixed suffix="%" inputMode="decimal" autoComplete="off" placeholder="0.0000000" {...props} />
}

export function SelectInput({
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  return (
    <select className={cn(control, 'appearance-none bg-[url(/chevron.svg)] bg-[length:20px] bg-position-[right_16px_center] bg-no-repeat pr-11', className)} {...rest}>
      {children}
    </select>
  )
}

/** Valor bloqueado, no editable. */
export function ReadOnlyField({ label, value, ariaValue }: { label: string; value: ReactNode; ariaValue?: string }) {
  return (
    <div className="rounded-card bg-surface-soft p-5 ring-1 ring-kipu-mint ring-inset">
      <div className="flex items-center gap-1.5 text-sm font-semibold text-kipu-dark">
        <Lock className="size-4" strokeWidth={2} aria-hidden />
        {label}
      </div>
      <output className="mt-1 block" aria-label={ariaValue ? `${label}: ${ariaValue}, solo lectura` : undefined}>
        {value}
      </output>
    </div>
  )
}

export function SearchField({ value, onChange, placeholder = 'Buscar', label = 'Buscar' }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" strokeWidth={1.75} aria-hidden />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(control, 'h-12 rounded-full pr-11 pl-12 [&::-webkit-search-cancel-button]:hidden')}
      />
      {value && (
        <button
          type="button"
          aria-label="Limpiar búsqueda"
          onClick={() => onChange('')}
          className="absolute top-1/2 right-1 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}

/** Entero ≥ 0 editable a mano, con flechas para subir o bajar de a una unidad. */
export function StepperInput({
  value,
  onChange,
  onBlur,
  min = 0,
  label,
  ...a
}: { value: string; onChange: (v: string) => void; onBlur?: () => void; min?: number; label: string; id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) {
  const n = /^\d+$/.test(value) ? Number(value) : null
  const btn =
    'pressable inline-flex size-11 items-center justify-center rounded-xl text-kipu-dark transition-colors hover:bg-kipu-mint-50 disabled:opacity-35'
  return (
    <div className="relative">
      <input
        {...a}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        onBlur={onBlur}
        inputMode="numeric"
        autoComplete="off"
        className={cn(control, 'num pr-26')}
      />
      <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
        <button type="button" className={btn} aria-label={`Bajar ${label}`} disabled={n !== null && n <= min} onClick={() => onChange(String(Math.max(min, (n ?? min) - 1)))}>
          <ChevronDown className="size-5" strokeWidth={2.25} aria-hidden />
        </button>
        <button type="button" className={btn} aria-label={`Subir ${label}`} onClick={() => onChange(String((n ?? min - 1) + 1))}>
          <ChevronUp className="size-5" strokeWidth={2.25} aria-hidden />
        </button>
      </div>
    </div>
  )
}

/* ---------- Selección ---------- */

interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}

export function SegmentedControl<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-neutral-soft p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-11 flex-1 rounded-full text-sm font-semibold transition-colors',
              active ? 'bg-surface text-kipu-dark shadow-card' : 'text-muted',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Opción grande tipo tarjeta (radio). */
export function ChoiceCard({
  checked,
  onSelect,
  title,
  detail,
  icon,
  disabled,
}: {
  checked: boolean
  onSelect: () => void
  title: string
  detail?: string
  icon?: ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'pressable flex w-full items-center gap-4 rounded-card bg-surface p-4 text-left shadow-card ring-inset',
        checked ? 'ring-2 ring-primary-strong' : 'ring-1 ring-line',
        disabled && 'opacity-45',
      )}
    >
      {icon && <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-soft text-kipu-dark">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block text-sm text-muted">{detail}</span>}
      </span>
      <span
        aria-hidden
        className={cn('flex size-6 shrink-0 items-center justify-center rounded-full ring-2 ring-inset', checked ? 'bg-primary-strong ring-primary-strong' : 'ring-line')}
      >
        {checked && <span className="size-2.5 rounded-full bg-white" />}
      </span>
    </button>
  )
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-8 w-13 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-50',
        checked ? 'bg-primary-strong' : 'bg-line ring-1 ring-line ring-inset',
      )}
    >
      <span
        className={cn(
          'absolute left-1 size-6 rounded-full bg-white shadow transition-transform duration-200 ease-[var(--ease-out-strong)]',
          checked && 'translate-x-5',
        )}
      />
    </button>
  )
}

export function QuantityStepper({ value, onChange, min = 0, max, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  const btn = 'pressable inline-flex size-11 items-center justify-center rounded-full text-kipu-dark disabled:opacity-35'
  return (
    <div className="inline-flex items-center rounded-full bg-surface-soft" role="group" aria-label={`Cantidad de ${label}`}>
      <button type="button" className={btn} aria-label="Quitar uno" disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus className="size-4.5" strokeWidth={2.25} aria-hidden />
      </button>
      <output className="num w-7 text-center font-bold" aria-live="polite">
        {value}
      </output>
      <button type="button" className={btn} aria-label="Agregar uno" disabled={max !== undefined && value >= max} onClick={() => onChange(value + 1)}>
        <Plus className="size-4.5" strokeWidth={2.25} aria-hidden />
      </button>
    </div>
  )
}

/* ---------- Imagen ---------- */

/** Selecciona una imagen y la reduce a 480px (data URL). La subida real se define con backend. */
export function ImagePicker({ value, onChange, label = 'Imagen' }: { value?: string; onChange: (v: string | undefined) => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null)

  async function handle(file: File) {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    onChange(canvas.toDataURL('image/webp', 0.8))
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={value ? `Cambiar ${label.toLowerCase()}` : `Agregar ${label.toLowerCase()}`}
        className="pressable flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-card bg-surface-soft text-kipu-dark ring-1 ring-kipu-mint ring-inset"
      >
        {value ? <img src={value} alt="" className="size-full object-cover" /> : <Camera className="size-7" strokeWidth={1.75} aria-hidden />}
      </button>
      <div className="flex flex-col items-start">
        <span className="text-sm font-semibold">{label}</span>
        {value && (
          <button type="button" onClick={() => onChange(undefined)} className="-ml-2 h-11 px-2 text-sm font-semibold text-link">
            Quitar
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void handle(f)
          e.target.value = ''
        }}
      />
    </div>
  )
}
