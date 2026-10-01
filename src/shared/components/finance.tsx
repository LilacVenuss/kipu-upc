import type { ReactNode } from 'react'
import type { Cuota, Moneda, Money as MoneyValue } from '@/models'
import { cn } from '@/shared/lib/cn'
import { ratio } from '@/shared/lib/decimal'
import { formatShortDate } from '@/shared/lib/format'
import { InfoTip } from './InfoTip'
import { Money } from './Money'
import { StatusChip } from './StatusChip'

/* ---------- StatCard: máximo 3 datos ---------- */

export function StatCard({ label, children, icon, tone = 'plain' }: { label: string; children: ReactNode; icon?: ReactNode; tone?: 'plain' | 'hero' }) {
  return (
    <div className={cn('h-full rounded-card p-5 shadow-card', tone === 'hero' ? 'bg-kipu-dark text-white' : 'bg-surface')}>
      <div className={cn('flex items-center gap-2 text-sm font-semibold', tone === 'hero' ? 'text-kipu-mint' : 'text-muted')}>
        {icon}
        {label}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  )
}

/* ---------- Fila etiqueta / valor ---------- */

export function DataRow({ label, info, children, strong }: { label: string; info?: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 py-2">
      <dt className={cn('flex items-center gap-1.5 text-[15px]', strong ? 'font-bold' : 'text-muted')}>
        {label}
        {info && <InfoTip label={label} text={info} />}
      </dt>
      <dd className={cn('text-right', strong ? 'font-bold' : 'font-semibold')}>{children}</dd>
    </div>
  )
}

export function DataList({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn('divide-y divide-line', className)}>{children}</dl>
}

/* ---------- CreditMeter: límite / usado / disponible ---------- */

export function CreditMeter({ limite, disponible, usado, moneda }: { limite: MoneyValue; disponible: MoneyValue; usado: MoneyValue; moneda: Moneda }) {
  const pct = ratio(usado, limite)
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-muted">Disponible</div>
          <Money value={disponible} moneda={moneda} size="lg" className="text-kipu-dark" />
        </div>
        <div className="text-right text-sm text-muted">
          Límite
          <div className="font-semibold text-text">
            <Money value={limite} moneda={moneda} />
          </div>
        </div>
      </div>
      <div
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-kipu-mint-50 ring-1 ring-kipu-mint ring-inset"
        role="meter"
        aria-label="Crédito usado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct * 100)}
      >
        <div className="h-full origin-left rounded-full bg-primary-strong transition-transform duration-500 ease-[var(--ease-out-strong)]" style={{ transform: `scaleX(${pct})` }} />
      </div>
    </div>
  )
}

/* ---------- BreakdownList: filas ordenadas + total ---------- */

export interface BreakdownLine {
  label: string
  value: MoneyValue
  info?: string
  tone?: 'danger'
}

export function BreakdownList({ lines, total, totalLabel = 'Total', moneda, ordered }: { lines: BreakdownLine[]; total: MoneyValue; totalLabel?: string; moneda: Moneda; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul'
  return (
    <div>
      <List className="space-y-1">
        {lines.map((l, i) => (
          <li key={l.label} className="flex min-h-11 items-center gap-3">
            {ordered && (
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-soft text-xs font-bold text-kipu-dark ring-1 ring-kipu-mint ring-inset" aria-hidden>
                {i + 1}
              </span>
            )}
            <span className={cn('flex flex-1 items-center gap-1.5 text-[15px]', l.tone === 'danger' ? 'font-semibold text-danger' : 'text-muted')}>
              {l.label}
              {l.info && <InfoTip label={l.label} text={l.info} />}
            </span>
            <Money value={l.value} moneda={moneda} className={l.tone === 'danger' ? 'text-danger' : undefined} />
          </li>
        ))}
      </List>
      <div className="mt-3 flex items-center justify-between border-t border-dashed border-kipu-mint pt-4">
        <span className="font-bold">{totalLabel}</span>
        <Money value={total} moneda={moneda} size="md" />
      </div>
    </div>
  )
}

/* ---------- QuipuStepper: cuerda con nudos ---------- */

/** Cuerda trenzada (rayas diagonales) del quipu */
const CUERDA = 'repeating-linear-gradient(115deg, #CDEFDD 0 3px, #E3F7EC 3px 6px)'
const CUERDA_HECHA = 'repeating-linear-gradient(115deg, #16E085 0 3px, #4FE7A2 3px 6px)'

/** Pasos como un quipu: nudos sobre una cuerda; verdes los hechos y el actual, pálidos los pendientes. */
export function QuipuStepper({ steps, current }: { steps: string[]; current: number }) {
  const avance = current / Math.max(1, steps.length - 1)
  return (
    <nav aria-label="Pasos de la compra" className="px-1">
      <ol className="relative flex justify-between">
        {/* La cuerda va de centro a centro del primer y último nudo */}
        <span className="absolute top-[20px] right-7 left-7 h-[5px] rounded-full" style={{ backgroundImage: CUERDA }} aria-hidden />
        <span
          className="absolute top-[20px] left-7 h-[5px] origin-left rounded-full transition-transform duration-300 ease-[var(--ease-out-strong)]"
          style={{ right: '1.75rem', backgroundImage: CUERDA_HECHA, transform: `scaleX(${avance})` }}
          aria-hidden
        />
        {steps.map((s, i) => {
          const done = i < current
          const active = i === current
          return (
            <li key={s} className="relative z-10 flex w-14 flex-col items-center gap-1.5" aria-current={active ? 'step' : undefined}>
              <span className="flex size-11 items-center justify-center">
                <img
                  src={done || active ? '/nudo-activo.webp' : '/nudo-pendiente.webp'}
                  alt=""
                  width={56}
                  height={56}
                  className={cn(
                    'transition-[width,height,filter] duration-300',
                    active ? 'size-11 drop-shadow-[0_4px_8px_rgb(22_224_133/0.45)]' : 'size-9',
                  )}
                />
              </span>
              <span className={cn('text-center text-[13px] leading-tight whitespace-nowrap', active ? 'font-bold text-[#0A7A4D]' : done ? 'font-semibold text-kipu-dark' : 'text-muted')}>
                {s}
                <span className="sr-only">{done ? ' (completado)' : active ? ' (actual)' : ''}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/* ---------- QuipuTimeline: cronograma vertical con nodos ---------- */

export function QuipuTimeline({ cuotas, moneda }: { cuotas: Cuota[]; moneda: Moneda }) {
  return (
    <ol className="relative">
      <span className="absolute top-4 bottom-4 left-[15px] w-0.5 rounded-full bg-kipu-mint" aria-hidden />
      {cuotas.map((q) => (
        <li key={q.numero} className="relative flex gap-4 pb-3 last:pb-0">
          <span
            className={cn(
              'relative z-10 mt-4 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-4 ring-bg',
              q.estado === 'PAGADA' && 'bg-primary-strong text-white',
              q.estado === 'VENCIDA' && 'bg-danger text-white',
              q.estado === 'PROXIMA' && 'bg-primary text-on-primary',
              q.estado === 'PENDIENTE' && 'bg-surface text-kipu-dark ring-kipu-mint',
            )}
            aria-hidden
          >
            {q.numero}
          </span>
          <div className="min-w-0 flex-1 rounded-card bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-muted">
                  <span className="sr-only">Cuota {q.numero}, </span>
                  {formatShortDate(q.fechaVencimiento)}
                </div>
                <Money value={q.cuota} moneda={moneda} size="md" />
              </div>
              <StatusChip estado={q.estado} />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
              <div>
                <dt className="text-muted">Interés</dt>
                <dd className="font-semibold">
                  <Money value={q.interes} moneda={moneda} className="text-xs" />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Capital</dt>
                <dd className="font-semibold">
                  <Money value={q.amortizacion} moneda={moneda} className="text-xs" />
                </dd>
              </div>
              <div className="text-right">
                <dt className="text-muted">Saldo</dt>
                <dd className="font-semibold">
                  <Money value={q.saldo} moneda={moneda} className="text-xs" />
                </dd>
              </div>
            </dl>
          </div>
        </li>
      ))}
    </ol>
  )
}
