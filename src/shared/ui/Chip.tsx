import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type ChipTone = 'success' | 'mint' | 'danger' | 'warning' | 'neutral' | 'red' | 'orange'

const tones: Record<ChipTone, string> = {
  success: 'bg-kipu-mint-50 text-kipu-dark ring-kipu-mint',
  mint: 'bg-kipu-mint text-kipu-dark ring-transparent',
  danger: 'bg-danger-soft text-danger ring-danger/15',
  warning: 'bg-warning-soft text-warning ring-warning/15',
  neutral: 'bg-neutral-soft text-neutral ring-line',
  red: 'bg-stock-out-soft text-stock-out ring-stock-out/20',
  orange: 'bg-stock-low-soft text-stock-low ring-stock-low/20',
}

export function Chip({ tone = 'neutral', icon: Icon, children, className }: { tone?: ChipTone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-3.5" strokeWidth={2.25} aria-hidden />}
      {children}
    </span>
  )
}
