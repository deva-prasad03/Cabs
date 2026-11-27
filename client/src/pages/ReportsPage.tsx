import {
  Clock3,
  Download,
  Printer,
  ReceiptText,
  Route,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, downloadFile, errorMessage } from '../lib/api'
import {
  CATEGORY_LABELS,
  cn,
  formatKm,
  inr,
  MODE_SHORT,
  monthLabel,
  PAYMENT_METHOD_LABELS,
} from '../lib/format'
import type { ExpenseCategory, ReportData, TripMode } from '../types'
import { MonthlyBars, SplitBar } from '../components/charts'
import { RangePicker, presetRange } from '../components/filters'
import {
  Button,
  EmptyState,
  PageHeader,
  SectionCard,
  Skeleton,
  StatCard,
} from '../components/ui'

function categoryColor(category: ExpenseCategory) {
  if (category === 'FUEL') return 'bg-amber'
  if (category === 'MAINTENANCE' || category === 'REPAIR') return 'bg-coral'
  if (category === 'EMI' || category === 'INSURANCE') return 'bg-slate'
  return 'bg-brand'
}

function CategoryBars({
  items,
}: {
  items: { category: ExpenseCategory; amount: number }[]
}) {
  const total = items.reduce((sum, item) => sum + item.amount, 0)
  const max = Math.max(1, ...items.map((item) => item.amount))

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item.category}>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-xs text-ink-soft">
              <span
                className={cn('h-2 w-2 rounded-full', categoryColor(item.category))}
              />
              {CATEGORY_LABELS[item.category]}
            </span>
            <span className="num text-xs font-medium text-ink">
              {inr(item.amount)}
              <span className="ml-1.5 text-[10px] font-normal text-ink-faint">
                {total > 0 ? Math.round((item.amount / total) * 100) : 0}%
              </span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-soft">
            <div
              className={cn('h-full rounded-full', categoryColor(item.category))}
              style={{ width: `${(item.amount / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ReportsPage() {
  const { push } = useToast()
  const [range, setRange] = useState(() => presetRange('6m'))
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api<ReportData>(
        `/reports?from=${range.from}&to=${range.to}`,
      )
      setData(response)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [range.from, range.to])

  useEffect(() => {
    void load()
  }, [load])

  async function download(kind: string, label: string) {
    setDownloading(kind)
    try {
      await downloadFile(
        `/reports/export/${kind}?from=${range.from}&to=${range.to}`,
        `${label}-${range.from}-to-${range.to}.csv`,
      )
      push({ title: 'Download ready', description: `${label} CSV saved.` })
    } catch (caught) {
      push({
        title: 'Download failed',
        description: errorMessage(caught),
        tone: 'error',
      })
    } finally {
      setDownloading('')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Business"
        title="Reports"
        description="The month-by-month picture of what you earned and spent."
        actions={
          <Button
            variant="secondary"
            icon={Printer}
            onClick={() => window.print()}
            className="no-print"
          >
            Print / PDF
          </Button>
        }
      />

      <div className="no-print mb-4">
        <RangePicker from={range.from} to={range.to} onChange={setRange} />
      </div>

      {loading && !data ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-36" />
            ))}
          </div>
          <Skeleton className="h-80" />
        </div>
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-semibold">Could not load reports</p>
          <p className="mt-1 text-xs text-ink-soft">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : data ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Net earnings"
              value={inr(data.totals.netEarnings)}
              icon={Wallet}
              hint={`${inr(data.totals.grossEarnings)} gross · ${inr(data.totals.driverFees)} driver fees`}
            />
            <StatCard
              label="Expenses"
              value={inr(data.totals.expenses)}
              icon={ReceiptText}
              tone="amber"
              hint={`Across ${data.totals.trips} completed trips`}
            />
            <StatCard
              label="Net profit"
              value={inr(data.totals.netProfit)}
              icon={TrendingUp}
              tone={data.totals.netProfit >= 0 ? 'brand' : 'coral'}
              hint={`${data.totals.distanceKm > 0 ? inr(data.totals.avgRatePerKm) : '—'} per km after costs`}
            />
            <StatCard
              label="Pending payments"
              value={inr(data.totals.pendingPayments)}
              icon={Clock3}
              tone="amber"
              hint={`${data.totals.cancelledTrips} cancelled trips excluded`}
            />
          </div>

          <div className="card grid grid-cols-2 divide-line-soft overflow-hidden sm:grid-cols-3 sm:divide-x lg:grid-cols-6">
            {[
              { label: 'Completed', value: String(data.totals.trips) },
              { label: 'Distance', value: formatKm(data.totals.distanceKm) },
              { label: 'Avg. trip', value: inr(data.totals.avgTripValue) },
              { label: 'Rate / km', value: inr(data.totals.avgRatePerKm) },
              { label: 'Gross', value: inr(data.totals.grossEarnings) },
              { label: 'Driver fees', value: inr(data.totals.driverFees) },
            ].map((item, index) => (
              <div
                key={item.label}
                className={cn(
                  'px-4 py-3.5',
                  index >= 3 && 'border-t border-line-soft sm:border-t-0',
                  index === 2 && 'border-t border-line-soft sm:border-t-0',
                  index === 1 && 'border-l border-line-soft sm:border-l-0',
                  index === 3 && 'border-l border-line-soft sm:border-l-0',
                  index === 5 && 'border-l border-line-soft sm:border-l-0',
                )}
              >
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-faint">
                  {item.label}
                </p>
                <p className="num mt-1 truncate text-xs font-medium text-ink">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
            <SectionCard
              title="Month by month"
              description="Net earnings after driver fees, against expenses."
              action={
                <div className="hidden items-center gap-3 text-[10px] font-semibold text-ink-soft sm:flex">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-brand" /> Earnings
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber" /> Expenses
                  </span>
                </div>
              }
              bodyClassName="px-2 pb-2 pt-4 sm:px-3"
            >
              <MonthlyBars data={data.months} />
              <div className="mt-2 overflow-x-auto border-t border-line-soft px-2 pt-2">
                <table className="w-full min-w-[480px]">
                  <thead>
                    <tr>
                      <th className="table-head px-2">Month</th>
                      <th className="table-head px-2 text-right">Trips</th>
                      <th className="table-head px-2 text-right">Earnings</th>
                      <th className="table-head px-2 text-right">Expenses</th>
                      <th className="table-head px-2 text-right">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {data.months.map((month) => (
                      <tr key={month.month}>
                        <td className="px-2 py-2 text-xs font-medium">
                          {monthLabel(month.month)}
                        </td>
                        <td className="num px-2 py-2 text-right text-[11px] text-ink-soft">
                          {month.trips}
                        </td>
                        <td className="num px-2 py-2 text-right text-[11px] text-ink-soft">
                          {inr(month.earnings)}
                        </td>
                        <td className="num px-2 py-2 text-right text-[11px] text-ink-soft">
                          {inr(month.expenses)}
                        </td>
                        <td
                          className={cn(
                            'num px-2 py-2 text-right text-[11px] font-semibold',
                            month.net >= 0 ? 'text-brand' : 'text-coral',
                          )}
                        >
                          {inr(month.net)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>

            <SectionCard
              title="Expense breakdown"
              description={`${inr(data.totals.expenses)} spent in this period.`}
            >
              {data.byCategory.length === 0 ? (
                <EmptyState
                  icon={ReceiptText}
                  title="No expenses"
                  description="Nothing was spent in this period."
                  compact
                />
              ) : (
                <CategoryBars items={data.byCategory} />
              )}
            </SectionCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <SectionCard title="Work mix" description="Net earnings by trip type.">
              <SplitBar
                items={[
                  {
                    label: MODE_SHORT.OWN_VEHICLE_SELF,
                    value:
                      data.byMode.find((row) => row.mode === 'OWN_VEHICLE_SELF')
                        ?.netEarnings ?? 0,
                    color: 'bg-brand',
                  },
                  {
                    label: MODE_SHORT.OWN_VEHICLE_HIRED_DRIVER,
                    value:
                      data.byMode.find(
                        (row) => row.mode === 'OWN_VEHICLE_HIRED_DRIVER',
                      )?.netEarnings ?? 0,
                    color: 'bg-amber',
                  },
                  {
                    label: MODE_SHORT.OTHER_VEHICLE_SELF,
                    value:
                      data.byMode.find((row) => row.mode === 'OTHER_VEHICLE_SELF')
                        ?.netEarnings ?? 0,
                    color: 'bg-slate',
                  },
                ]}
              />
              <div className="mt-5 space-y-2 border-t border-line-soft pt-4">
                {data.byMode.map((row) => (
                  <div
                    key={row.mode}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span className="text-ink-soft">{MODE_SHORT[row.mode]}</span>
                    <span className="text-ink-faint">
                      {row.trips} trips · {formatKm(row.distanceKm)}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Payment mix" description="How customers paid.">
              {data.byPaymentMethod.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title="No payments"
                  description="No completed trips in this period."
                  compact
                />
              ) : (
                <div className="space-y-3">
                  {data.byPaymentMethod.map((row) => {
                    const max = Math.max(
                      1,
                      ...data.byPaymentMethod.map((item) => item.amount),
                    )
                    return (
                      <div key={row.method}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-ink-soft">
                            {PAYMENT_METHOD_LABELS[row.method]}
                          </span>
                          <span className="num font-medium text-ink">
                            {inr(row.amount)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-soft">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${(row.amount / max) * 100}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-ink-faint">
                          {row.trips} trips
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Payment status" description="What is still owed.">
              <div className="space-y-3">
                {data.byPaymentStatus.map((row) => (
                  <div
                    key={row.status}
                    className="flex items-center justify-between rounded-xl bg-paper px-3.5 py-3"
                  >
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                        {row.status}
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink-faint">
                        {row.count} trips
                      </p>
                    </div>
                    <p
                      className={cn(
                        'num text-xs font-semibold',
                        row.status === 'PENDING' && 'text-coral',
                        row.status === 'PARTIAL' && 'text-[#a06c1d]',
                      )}
                    >
                      {inr(row.amount)}
                    </p>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          <SectionCard
            title="Vehicle performance"
            description="Earnings and costs attributed to each car."
            bodyClassName="p-0"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="border-b border-line bg-paper/50">
                  <tr>
                    <th className="table-head">Vehicle</th>
                    <th className="table-head text-right">Trips</th>
                    <th className="table-head text-right">Distance</th>
                    <th className="table-head text-right">Earnings</th>
                    <th className="table-head text-right">Expenses</th>
                    <th className="table-head text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {data.byVehicle.map((row) => (
                    <tr key={row.id ?? 'external'}>
                      <td className="table-cell">
                        <p className="text-xs font-semibold">{row.name}</p>
                        <p className="mt-0.5 text-[10px] text-ink-faint">
                          {row.registrationNo}
                        </p>
                      </td>
                      <td className="table-cell num text-right text-xs">{row.trips}</td>
                      <td className="table-cell num text-right text-xs">
                        {formatKm(row.distanceKm)}
                      </td>
                      <td className="table-cell num text-right text-xs">
                        {inr(row.earnings)}
                      </td>
                      <td className="table-cell num text-right text-xs">
                        {inr(row.expenses)}
                      </td>
                      <td
                        className={cn(
                          'table-cell num text-right text-xs font-semibold',
                          row.net >= 0 ? 'text-brand' : 'text-coral',
                        )}
                      >
                        {inr(row.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
            <SectionCard
              title="Best trips"
              description="Highest net earning in this period."
              bodyClassName="p-0"
            >
              {data.topTrips.length === 0 ? (
                <EmptyState
                  icon={Route}
                  title="No trips"
                  description="Nothing completed in this period."
                  compact
                />
              ) : (
                <div className="divide-y divide-line-soft">
                  {data.topTrips.map((trip, index) => (
                    <div key={trip.id} className="flex items-center gap-3 px-5 py-3">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-paper text-[10px] font-bold text-ink-faint">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">
                          {trip.customerName || 'Walk-in customer'}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-ink-faint">
                          {MODE_SHORT[trip.mode as TripMode]} ·{' '}
                          {formatKm(trip.distanceKm)}
                        </p>
                      </div>
                      <p className="num text-xs font-semibold">{inr(trip.netEarning)}</p>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Export your ledger"
              description="CSV files open directly in Excel, Sheets or Numbers."
              className="no-print"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  {
                    kind: 'trips',
                    label: 'Trips',
                    description: 'Every fare, fee and payment',
                  },
                  {
                    kind: 'expenses',
                    label: 'Expenses',
                    description: 'Fuel, tolls and repairs',
                  },
                  {
                    kind: 'maintenance',
                    label: 'Maintenance',
                    description: 'Service history and due dates',
                  },
                  {
                    kind: 'summary',
                    label: 'Summary',
                    description: 'Profit and loss totals',
                  },
                ].map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => download(item.kind, item.label.toLowerCase())}
                    disabled={downloading !== ''}
                    className="flex items-start gap-3 rounded-xl border border-line bg-white p-3.5 text-left transition hover:border-brand disabled:opacity-60"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                      <Download size={15} />
                    </span>
                    <span>
                      <span className="block text-xs font-bold text-ink">
                        {downloading === item.kind ? 'Preparing…' : item.label}
                      </span>
                      <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-faint">
                        {item.description}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink-faint">
                Exports use the same date range shown above: {data.range.from} to{' '}
                {data.range.to}.
              </p>
            </SectionCard>
          </div>
        </div>
      ) : null}
    </div>
  )
}
