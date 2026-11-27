import { CalendarDays } from 'lucide-react'
import {
  addDaysISO,
  cn,
  lastMonthRange,
  monthStartISO,
  todayISO,
} from '../lib/format'

type Range = { from: string; to: string }

type PresetKey = '7d' | '30d' | '90d' | 'month' | 'last-month' | '6m'

const presetLabels: Record<PresetKey, string> = {
  '7d': '7 days',
  '30d': '30 days',
  '90d': '90 days',
  month: 'This month',
  'last-month': 'Last month',
  '6m': '6 months',
}

export function presetRange(key: PresetKey): Range {
  if (key === '7d') return { from: addDaysISO(-6), to: todayISO() }
  if (key === '30d') return { from: addDaysISO(-29), to: todayISO() }
  if (key === '90d') return { from: addDaysISO(-89), to: todayISO() }
  if (key === 'month') return { from: monthStartISO(), to: todayISO() }
  if (key === 'last-month') return lastMonthRange()
  return { from: addDaysISO(-181), to: todayISO() }
}

export function RangeTabs({
  from,
  onChange,
  keys = ['7d', '30d', '90d', 'month'],
}: {
  from: string
  onChange: (range: Range) => void
  keys?: PresetKey[]
}) {
  return (
    <div className="scrollbar-none flex items-center gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1">
      {keys.map((key) => {
        const range = presetRange(key)
        const active = from === range.from
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(range)}
            className={cn(
              'whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold transition',
              active
                ? 'bg-ink text-white'
                : 'text-ink-soft hover:bg-paper hover:text-ink',
            )}
          >
            {presetLabels[key]}
          </button>
        )
      })}
    </div>
  )
}

export function RangePicker({
  from,
  to,
  onChange,
}: {
  from: string
  to: string
  onChange: (range: Range) => void
}) {
  return (
    <div className="card p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="scrollbar-none flex items-center gap-1 overflow-x-auto">
          {(
            ['7d', '30d', '90d', 'month', 'last-month', '6m'] as PresetKey[]
          ).map((key) => {
            const range = presetRange(key)
            const active = from === range.from && to === range.to
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange(range)}
                className={cn(
                  'whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold transition',
                  active
                    ? 'bg-ink text-white'
                    : 'text-ink-soft hover:bg-paper hover:text-ink',
                )}
              >
                {presetLabels[key]}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays size={15} className="shrink-0 text-ink-faint" />
          <input
            type="date"
            value={from}
            max={to}
            onChange={(event) => onChange({ from: event.target.value, to })}
            className="field w-auto px-2.5 py-1.5 text-xs"
            aria-label="Start date"
          />
          <span className="text-[11px] text-ink-faint">to</span>
          <input
            type="date"
            value={to}
            min={from}
            max={todayISO()}
            onChange={(event) => onChange({ from, to: event.target.value })}
            className="field w-auto px-2.5 py-1.5 text-xs"
            aria-label="End date"
          />
        </div>
      </div>
    </div>
  )
}
