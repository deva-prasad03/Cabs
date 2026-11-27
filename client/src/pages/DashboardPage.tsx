import {
  ArrowRight,
  CalendarDays,
  CarFront,
  Clock3,
  Fuel,
  Gauge,
  Plus,
  ReceiptText,
  Route,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api, errorMessage } from '../lib/api'
import {
  cn,
  formatDateShort,
  formatKm,
  greeting,
  inr,
  CATEGORY_LABELS,
  MODE_LABELS,
  MODE_SHORT,
  PAYMENT_STATUS_LABELS,
  percent,
} from '../lib/format'
import type { DashboardData, ExpenseCategory, PaymentStatus, TripMode } from '../types'
import { RangeTabs, presetRange } from '../components/filters'
import { ReminderList } from '../components/ReminderList'
import { TrendChart, SplitBar } from '../components/charts'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  SectionCard,
  Skeleton,
  StatCard,
} from '../components/ui'

function modeTone(mode: TripMode) {
  if (mode === 'OWN_VEHICLE_SELF') return 'brand' as const
  if (mode === 'OWN_VEHICLE_HIRED_DRIVER') return 'amber' as const
  return 'slate' as const
}

function paymentTone(status: PaymentStatus) {
  if (status === 'PAID') return 'brand' as const
  if (status === 'PARTIAL') return 'amber' as const
  return 'coral' as const
}

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [range, setRange] = useState(() => presetRange('30d'))
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api<DashboardData>(
        `/dashboard?from=${range.from}&to=${range.to}`,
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

  const firstName = user?.name?.split(' ')[0] ?? 'Driver'
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div>
      <PageHeader
        eyebrow={today}
        title={`${greeting()}, ${firstName}.`}
        description="A clear view of what the road earned and what it cost."
        actions={
          <>
            <RangeTabs from={range.from} onChange={setRange} />
            <Button
              icon={Plus}
              onClick={() => navigate('/trips?new=1')}
              className="hidden sm:inline-flex"
            >
              Add trip
            </Button>
          </>
        }
      />

      {loading && !data ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-semibold text-ink">Could not load your dashboard</p>
          <p className="mt-1 text-xs text-ink-soft">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : data ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Earnings"
              value={inr(data.totals.netEarnings)}
              icon={Wallet}
              trend={data.comparison.netEarnings}
              hint={`${inr(data.totals.grossEarnings)} gross · ${inr(data.totals.driverFees)} driver fees`}
            />
            
            <StatCard
              label="Net profit"
              value={inr(data.totals.netProfit)}
              icon={TrendingUp}
              tone={data.totals.netProfit >= 0 ? 'brand' : 'coral'}
              trend={data.comparison.netProfit}
              hint={`${inr(data.totals.expenses)} spent on the business`}
            />
            <StatCard
              label="Pending payments"
              value={inr(data.totals.pendingPayments)}
              icon={Clock3}
              tone="amber"
              hint={`${data.totals.paidTrips} of ${data.totals.trips} trips fully paid`}
            />
            <StatCard
              label="Trips completed"
              value={String(data.totals.trips)}
              icon={Route}
              tone="slate"
              trend={data.comparison.trips}
              hint={`${formatKm(data.totals.distanceKm)} · ${data.totals.activeDays} active days`}
            />
          </div>

          <div className="grid gap-4">
            <SectionCard title="Expense categories" description="Every expense category in the selected period." bodyClassName="p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line-soft bg-line-soft sm:grid-cols-4">
                {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((category) => {
                  const amount = data.byCategory.find((item) => item.category === category)?.amount ?? 0
                  return (
                    <div key={category} className="flex items-center gap-3 bg-white px-4 py-4">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper text-ink-faint"><ReceiptText size={15} /></span>
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-faint">{CATEGORY_LABELS[category]}</p>
                        <p className="num mt-0.5 truncate text-sm font-medium text-ink">{inr(amount)}</p>
                      </div>
                    </div>
                  )
                })}
                <span className="flex items-center gap-3 bg-white px-4 py-4">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink">TOTAL EXPENSE:</p>
                  <p className="num mt-0.5 truncate text-sm font-medium text-ink">{inr(data.totals.expenses)}</p>
                </span>
              </div>
            </SectionCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
            <SectionCard
              title="Earnings vs expenses"
              description="Net earnings after driver fees, against everything you spent."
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
              bodyClassName="px-2 pb-4 pt-6 sm:px-3 sm:pb-5"
            >
              <TrendChart data={data.daily} />
            </SectionCard>

            <SectionCard
              title="Where it came from"
              description={`${data.range.days} days of work`}
            >
              <SplitBar
                items={[
                  {
                    label: 'Own car · self driven',
                    value:
                      data.byMode.find((row) => row.mode === 'OWN_VEHICLE_SELF')
                        ?.netEarnings ?? 0,
                    color: 'bg-brand',
                  },
                  {
                    label: 'Own car · hired driver',
                    value:
                      data.byMode.find(
                        (row) => row.mode === 'OWN_VEHICLE_HIRED_DRIVER',
                      )?.netEarnings ?? 0,
                    color: 'bg-amber',
                  },
                  {
                    label: 'Acting driver · other car',
                    value:
                      data.byMode.find((row) => row.mode === 'OTHER_VEHICLE_SELF')
                        ?.netEarnings ?? 0,
                    color: 'bg-slate',
                  },
                ]}
              />
              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-line-soft pt-4">
                {data.byPaymentStatus.map((row) => (
                  <div key={row.status} className="rounded-xl bg-paper px-3 py-2.5">
                    <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                      {PAYMENT_STATUS_LABELS[row.status]}
                    </p>
                    <p className="num mt-1 text-xs font-medium text-ink">
                      {inr(row.amount)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-ink-faint">
                      {row.count} trips
                    </p>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
            <SectionCard
              title="Recent trips"
              description="The latest activity in this period."
              action={
                <Link
                  to="/trips"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline"
                >
                  View all <ArrowRight size={13} />
                </Link>
              }
              bodyClassName="p-0"
            >
              {data.recentTrips.length === 0 ? (
                <EmptyState
                  icon={Route}
                  title="No trips in this period"
                  description="Log your first trip to start seeing earnings here."
                  compact
                  action={
                    <Button size="sm" icon={Plus} onClick={() => navigate('/trips?new=1')}>
                      Add trip
                    </Button>
                  }
                />
              ) : (
                <div className="divide-y divide-line-soft">
                  {data.recentTrips.map((trip) => (
                    <Link
                      key={trip.id}
                      to={`/trips?edit=${trip.id}`}
                      className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-paper/60"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-ink-faint">
                        <Route size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-xs font-semibold text-ink">
                            {trip.customerName || 'Walk-in customer'}
                          </p>
                          <Badge tone={modeTone(trip.mode)} className="hidden sm:inline-flex">
                            {MODE_SHORT[trip.mode]}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-ink-faint">
                          {formatDateShort(trip.tripDate)} ·{' '}
                          {[trip.startLocation, trip.endLocation]
                            .filter(Boolean)
                            .join(' → ') || MODE_LABELS[trip.mode]}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="num text-xs font-semibold text-ink">
                          {inr(trip.netEarning)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-faint">
                          {formatKm(trip.distanceKm)}
                        </p>
                      </div>
                      <Badge tone={paymentTone(trip.paymentStatus)} className="hidden md:inline-flex">
                        {PAYMENT_STATUS_LABELS[trip.paymentStatus]}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Needs attention"
              description="Documents, service and unpaid trips."
              action={
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline"
                >
                  Manage <ArrowRight size={13} />
                </Link>
              }
              bodyClassName="max-h-96 overflow-y-auto"
            >
              <ReminderList items={data.reminders} compact />
            </SectionCard>
          </div>

          <SectionCard
            title="Vehicle performance"
            description="How each car is contributing in this period."
            bodyClassName="p-4 sm:p-5"
          >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {data.vehicles.map((vehicle) => (
                <Link
                  key={vehicle.id}
                  to="/vehicles"
                  className="rounded-2xl border border-line bg-white p-4 transition hover:border-brand/40 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                        <CarFront size={17} />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-ink">{vehicle.name}</p>
                        <p className="mt-0.5 text-[10px] text-ink-faint">
                          {vehicle.registrationNo}
                        </p>
                      </div>
                    </div>
                    <Badge tone={vehicle.status === 'ACTIVE' ? 'brand' : 'amber'} dot>
                      {vehicle.status === 'ACTIVE' ? 'Active' : 'In service'}
                    </Badge>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                        Trips
                      </p>
                      <p className="num mt-0.5 text-xs font-medium">{vehicle.trips}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                        Net
                      </p>
                      <p className="num mt-0.5 text-xs font-medium">
                        {inr(vehicle.netEarnings)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                        Profit
                      </p>
                      <p
                        className={cn(
                          'num mt-0.5 text-xs font-medium',
                          vehicle.netProfit >= 0 ? 'text-brand' : 'text-coral',
                        )}
                      >
                        {inr(vehicle.netProfit)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line-soft pt-2.5 text-[10px] text-ink-faint">
                    <span className="flex items-center gap-1">
                      <Gauge size={12} /> {formatKm(vehicle.currentOdometer)}
                    </span>
                    <span>{formatKm(vehicle.distanceKm)} this period</span>
                  </div>
                </Link>
              ))}

              {data.externalWork.trips > 0 && (
                <div className="rounded-2xl border border-dashed border-line bg-paper/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-soft text-slate">
                        <Route size={17} />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-ink">Acting driver work</p>
                        <p className="mt-0.5 text-[10px] text-ink-faint">
                          Other people’s cars
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                        Trips
                      </p>
                      <p className="num mt-0.5 text-xs font-medium">
                        {data.externalWork.trips}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                        Distance
                      </p>
                      <p className="num mt-0.5 text-xs font-medium">
                        {formatKm(data.externalWork.distanceKm)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                        Earned
                      </p>
                      <p className="num mt-0.5 text-xs font-medium">
                        {inr(data.externalWork.netEarnings)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-line-soft pt-2.5 text-[10px] text-ink-faint">
                    No fuel or vehicle cost attached.
                  </p>
                </div>
              )}
            </div>
          </SectionCard>

         

          <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
            {data.comparison.netProfit !== null && (
              <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[10px] text-ink-faint">
                <CalendarDays size={12} />
                Compared with the previous {data.range.days} days · Net profit{' '}
                <span
                  className={cn(
                    'font-semibold',
                    (data.comparison.netProfit ?? 0) >= 0 ? 'text-brand' : 'text-coral',
                  )}
                >
                  {percent(data.comparison.netProfit)}
                </span>
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-7 w-32" />
            <Skeleton className="mt-4 h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="card p-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-6 h-48 w-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  )
}
