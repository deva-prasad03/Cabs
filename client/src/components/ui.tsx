import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Loader2,
  type LucideIcon,
} from 'lucide-react'
import type {
  ButtonHTMLAttributes,
  ReactNode,
} from 'react'
import { cn, percent } from '../lib/format'

export function Logo({
  light = false,
  compact = false,
}: {
  light?: boolean
  compact?: boolean
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
          light ? 'bg-white/10 text-white' : 'bg-brand text-white',
        )}
      >
        <Gauge size={19} strokeWidth={2.2} />
      </span>
      {!compact && (
        <div className="leading-none">
          <p
            className={cn(
              'text-[17px] font-extrabold tracking-[-0.03em]',
              light ? 'text-white' : 'text-ink',
            )}
          >
            CabLedger
          </p>
          <p
            className={cn(
              'mt-1 text-[9px] font-bold uppercase tracking-[0.22em]',
              light ? 'text-white/45' : 'text-ink-faint',
            )}
          >
            Driver console
          </p>
        </div>
      )}
    </div>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  loading?: boolean
  icon?: LucideIcon
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
  }
  return (
    <button
      className={cn(
        variants[variant],
        size === 'sm' && 'px-3 py-2 text-xs',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : (
        Icon && <Icon size={16} />
      )}
      {children}
    </button>
  )
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label?: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="ml-1 text-coral">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1.5 text-[11px] text-ink-faint">{hint}</p>}
      {error && <p className="mt-1.5 text-[11px] font-medium text-coral">{error}</p>}
    </div>
  )
}

type BadgeTone = 'brand' | 'amber' | 'coral' | 'slate' | 'neutral'

export function Badge({
  tone = 'neutral',
  children,
  dot = false,
  className,
}: {
  tone?: BadgeTone
  children: ReactNode
  dot?: boolean
  className?: string
}) {
  const tones: Record<BadgeTone, string> = {
    brand: 'bg-brand-soft text-brand-dark',
    amber: 'bg-amber-soft text-[#96661b]',
    coral: 'bg-coral-soft text-coral',
    slate: 'bg-slate-soft text-slate',
    neutral: 'bg-paper-deep text-ink-soft',
  }
  const dots: Record<BadgeTone, string> = {
    brand: 'bg-brand',
    amber: 'bg-amber',
    coral: 'bg-coral',
    slate: 'bg-slate',
    neutral: 'bg-ink-faint',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]',
        tones[tone],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dots[tone])} />}
      {children}
    </span>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cn('grid place-items-center py-16', className)}>
      <Loader2 size={24} className="animate-spin text-brand" />
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-brand">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-extrabold tracking-[-0.04em] text-ink sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  trend,
  trendLabel = 'vs previous period',
  invertTrend = false,
}: {
  label: string
  value: string
  hint?: string
  icon?: LucideIcon
  tone?: 'brand' | 'amber' | 'coral' | 'slate'
  trend?: number | null
  trendLabel?: string
  invertTrend?: boolean
}) {
  const tones = {
    brand: 'bg-brand-soft text-brand',
    amber: 'bg-amber-soft text-[#a06c1d]',
    coral: 'bg-coral-soft text-coral',
    slate: 'bg-slate-soft text-slate',
  }

  const positive = trend !== null && trend !== undefined && trend >= 0
  const good = invertTrend ? !positive : positive

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-ink-faint">
          {label}
        </p>
        {Icon && (
          <span
            className={cn(
              'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
              tones[tone],
            )}
          >
            <Icon size={17} />
          </span>
        )}
      </div>
      <p className="num mt-3 text-[26px] font-medium leading-none tracking-[-0.04em] text-ink">
        {value}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        {trend !== undefined && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 text-[11px] font-bold',
              good ? 'text-brand' : 'text-coral',
            )}
          >
            {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {percent(trend)}
          </span>
        )}
        <span className="text-[11px] text-ink-faint">
          {trend !== undefined ? trendLabel : hint}
        </span>
      </div>
      {hint && trend !== undefined && (
        <p className="mt-1 text-[11px] text-ink-faint">{hint}</p>
      )}
    </div>
  )
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('card overflow-hidden', className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6">
          <div>
            {title && (
              <h2 className="text-[15px] font-bold tracking-[-0.02em] text-ink">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 text-xs text-ink-faint">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div className={cn('p-5 sm:p-6', bodyClassName)}>{children}</div>
    </section>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'py-8' : 'py-14',
      )}
    >
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-paper-deep text-ink-faint">
        <Icon size={21} />
      </span>
      <p className="mt-4 text-sm font-semibold text-ink">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-faint">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line-soft px-4 py-3 sm:flex-row">
      <p className="text-[11px] text-ink-faint">
        Showing <span className="font-semibold text-ink-soft">{start}</span>–
        <span className="font-semibold text-ink-soft">{end}</span> of{' '}
        <span className="font-semibold text-ink-soft">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="min-w-20 text-center text-[11px] font-semibold text-ink-soft">
          Page {page} of {pages}
        </span>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-paper-deep', className)} />
}
