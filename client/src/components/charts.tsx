import { useId, useState } from 'react'
import {
  compactInr,
  formatDateShort,
  inr,
  monthLabel,
} from '../lib/format'

type DailyPoint = {
  date: string
  earnings: number
  expenses: number
  trips?: number
}

export function TrendChart({ data }: { data: DailyPoint[] }) {
  const gradientId = useId().replace(/:/g, '')
  const [hover, setHover] = useState<number | null>(null)

  if (data.length === 0) {
    return (
      <div className="grid h-56 place-items-center text-xs text-ink-faint">
        No activity in this period yet.
      </div>
    )
  }

  const width = 760
  const height = 230
  const padX = 10
  const padTop = 16
  const padBottom = 28
  const plotWidth = width - padX * 2
  const plotHeight = height - padTop - padBottom
  const max = Math.max(1, ...data.flatMap((point) => [point.earnings, point.expenses]))
  const x = (index: number) =>
    padX + (data.length === 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth)
  const y = (value: number) => padTop + (1 - value / max) * plotHeight

  const earningsLine = data
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.earnings).toFixed(1)}`)
    .join(' ')
  const expenseLine = data
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.expenses).toFixed(1)}`)
    .join(' ')
  const area = `${earningsLine} L${x(data.length - 1).toFixed(1)},${height - padBottom} L${x(0).toFixed(1)},${height - padBottom} Z`

  const labelIndices = Array.from(
    new Set(
      [0, Math.floor((data.length - 1) * 0.25), Math.floor((data.length - 1) * 0.5), Math.floor((data.length - 1) * 0.75), data.length - 1].map(
        (index) => Math.max(0, Math.min(data.length - 1, index)),
      ),
    ),
  )

  const hovered = hover !== null ? data[hover] : null

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full touch-none"
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          const relative = ((event.clientX - rect.left) / rect.width) * width
          const index = Math.round(
            ((relative - padX) / Math.max(1, plotWidth)) * (data.length - 1),
          )
          setHover(Math.max(0, Math.min(data.length - 1, index)))
        }}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label="Earnings and expenses trend"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e7c66" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0e7c66" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const value = max * (1 - ratio)
          const lineY = padTop + ratio * plotHeight
          return (
            <g key={ratio}>
              <line
                x1={padX}
                x2={width - padX}
                y1={lineY}
                y2={lineY}
                stroke="#ece7dc"
                strokeDasharray={ratio === 1 ? '0' : '3 4'}
              />
              <text
                x={width - padX}
                y={lineY - 5}
                textAnchor="end"
                fontSize="9"
                fill="#9aa39d"
                fontFamily="DM Mono, monospace"
              >
                {compactInr(value)}
              </text>
            </g>
          )
        })}

        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={expenseLine}
          fill="none"
          stroke="#dfa03c"
          strokeWidth="1.8"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <path
          d={earningsLine}
          fill="none"
          stroke="#0e7c66"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {labelIndices.map((index) => (
          <text
            key={index}
            x={x(index)}
            y={height - 6}
            textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
            fontSize="9.5"
            fill="#9aa39d"
          >
            {formatDateShort(data[index].date)}
          </text>
        ))}

        {hover !== null && hovered && (
          <g>
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={padTop}
              y2={height - padBottom}
              stroke="#14201c"
              strokeOpacity="0.18"
            />
            <circle cx={x(hover)} cy={y(hovered.earnings)} r="4" fill="#0e7c66" stroke="white" strokeWidth="2" />
            <circle cx={x(hover)} cy={y(hovered.expenses)} r="4" fill="#dfa03c" stroke="white" strokeWidth="2" />
          </g>
        )}
      </svg>

      {hover !== null && hovered && (
        <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px]">
          <span className="font-semibold text-ink">{formatDateShort(hovered.date)}</span>
          <span className="flex items-center gap-1.5 text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Earnings{' '}
            <span className="num font-medium text-ink">{inr(hovered.earnings)}</span>
          </span>
          <span className="flex items-center gap-1.5 text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-amber" /> Expenses{' '}
            <span className="num font-medium text-ink">{inr(hovered.expenses)}</span>
          </span>
          {hovered.trips !== undefined && (
            <span className="text-ink-faint">{hovered.trips} trips</span>
          )}
        </div>
      )}
    </div>
  )
}

export function MonthlyBars({
  data,
}: {
  data: { month: string; earnings: number; expenses: number }[]
}) {
  if (data.length === 0) {
    return (
      <div className="grid h-56 place-items-center text-xs text-ink-faint">
        No monthly data yet.
      </div>
    )
  }

  const width = 760
  const height = 250
  const padTop = 18
  const padBottom = 30
  const padX = 12
  const plotWidth = width - padX * 2
  const plotHeight = height - padTop - padBottom
  const max = Math.max(
    1,
    ...data.flatMap((point) => [point.earnings, point.expenses]),
  )
  const groupWidth = plotWidth / data.length
  const barWidth = Math.min(22, groupWidth * 0.26)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Monthly earnings and expenses">
      {[0, 0.5, 1].map((ratio) => {
        const lineY = padTop + ratio * plotHeight
        return (
          <g key={ratio}>
            <line
              x1={padX}
              x2={width - padX}
              y1={lineY}
              y2={lineY}
              stroke="#ece7dc"
              strokeDasharray={ratio === 1 ? '0' : '3 4'}
            />
            <text
              x={width - padX}
              y={lineY - 5}
              textAnchor="end"
              fontSize="9"
              fill="#9aa39d"
              fontFamily="DM Mono, monospace"
            >
              {compactInr(max * (1 - ratio))}
            </text>
          </g>
        )
      })}

      {data.map((point, index) => {
        const center = padX + groupWidth * index + groupWidth / 2
        const earningsHeight = (point.earnings / max) * plotHeight
        const expenseHeight = (point.expenses / max) * plotHeight
        return (
          <g key={point.month}>
            <rect
              x={center - barWidth - 3}
              y={padTop + plotHeight - earningsHeight}
              width={barWidth}
              height={Math.max(2, earningsHeight)}
              rx="4"
              fill="#0e7c66"
            />
            <rect
              x={center + 3}
              y={padTop + plotHeight - expenseHeight}
              width={barWidth}
              height={Math.max(2, expenseHeight)}
              rx="4"
              fill="#dfa03c"
              opacity="0.85"
            />
            <text
              x={center}
              y={height - 8}
              textAnchor="middle"
              fontSize="9.5"
              fill="#7d8882"
            >
              {monthLabel(point.month)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function SplitBar({
  items,
}: {
  items: { label: string; value: number; color: string; hint?: string }[]
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-line-soft">
        {items.map((item) => (
          <div
            key={item.label}
            className={item.color}
            style={{ width: `${total > 0 ? (item.value / total) * 100 : 0}%` }}
            title={`${item.label}: ${inr(item.value)}`}
          />
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-xs text-ink-soft">
              <span className={`h-2 w-2 shrink-0 rounded-full ${item.color}`} />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="num shrink-0 text-xs font-medium text-ink">
              {inr(item.value)}
              <span className="ml-1.5 text-[10px] font-normal text-ink-faint">
                {total > 0 ? Math.round((item.value / total) * 100) : 0}%
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
