import {
  CalendarClock,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Wallet,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Reminder } from '../types'
import { cn, formatDate, inr } from '../lib/format'

const icons = {
  document: FileText,
  maintenance: Wrench,
  license: ShieldCheck,
  payment: Wallet,
}

export function ReminderList({
  items,
  compact = false,
}: {
  items: Reminder[]
  compact?: boolean
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center py-6 text-center">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
          <CheckCircle2 size={18} />
        </span>
        <p className="mt-3 text-sm font-semibold text-ink">All clear</p>
        <p className="mt-0.5 text-xs text-ink-faint">
          No documents or services need attention.
        </p>
      </div>
    )
  }

  return (
    <div className={cn('divide-y divide-line-soft', compact && '-my-1')}>
      {items.map((item) => {
        const Icon = icons[item.kind] ?? CalendarClock
        return (
          <Link
            key={item.id}
            to={item.link}
            className="group flex items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            <span
              className={cn(
                'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                item.severity === 'overdue' && 'bg-coral-soft text-coral',
                item.severity === 'soon' && 'bg-amber-soft text-[#a06c1d]',
                item.severity === 'info' && 'bg-brand-soft text-brand',
              )}
            >
              <Icon size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-ink group-hover:text-brand">
                  {item.title}
                </p>
                {item.amount !== undefined && (
                  <span className="num shrink-0 text-xs font-semibold text-coral">
                    {inr(item.amount)}
                  </span>
                )}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-faint">
                {item.message}
              </p>
              {item.dueDate && (
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-ink-faint">
                  {item.severity === 'overdue' ? 'Overdue · ' : 'Due · '}
                  {formatDate(item.dueDate)}
                </p>
              )}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
