import {
  MapPin,
  Pencil,
  Plus,
  Route,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import { useDebouncedValue } from '../lib/hooks'
import {
  cn,
  formatDate,
  formatKm,
  inr,
  MODE_LABELS,
  MODE_SHORT,
  PAYMENT_STATUS_LABELS,
} from '../lib/format'
import type {
  PaymentStatus,
  Trip,
  TripListResponse,
  TripMode,
  Vehicle,
  VehicleOption,
} from '../types'
import { TripForm } from '../components/TripForm'
import { ConfirmDialog } from '../components/Modal'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Pagination,
  Spinner,
} from '../components/ui'

const PAGE_SIZE = 20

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

export default function TripsPage() {
  const { push } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [vehicles, setVehicles] = useState<VehicleOption[]>([])
  const [trips, setTrips] = useState<Trip[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const search = useDebouncedValue(searchInput, 300)
  const [mode, setMode] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Trip | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Trip | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadTrips = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })
      if (search) params.set('search', search)
      if (mode) params.set('mode', mode)
      if (paymentStatus) params.set('paymentStatus', paymentStatus)
      if (vehicleId) params.set('vehicleId', vehicleId)
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      const response = await api<TripListResponse>(`/trips?${params.toString()}`)
      setTrips(response.items)
      setTotal(response.total)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [page, search, mode, paymentStatus, vehicleId, from, to])

  useEffect(() => {
    void loadTrips()
  }, [loadTrips])

  useEffect(() => {
    api<{ items: Vehicle[] }>('/vehicles')
      .then((response) =>
        setVehicles(
          response.items.map((vehicle) => ({
            id: vehicle.id,
            name: vehicle.name,
            registrationNo: vehicle.registrationNo,
          })),
        ),
      )
      .catch(() => setVehicles([]))
  }, [])

  useEffect(() => {
    setPage(1)
  }, [search, mode, paymentStatus, vehicleId, from, to])

  useEffect(() => {
    if (!searchParams.get('new')) return
    setEditing(null)
    setFormOpen(true)
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const id = searchParams.get('edit')
    if (!id) return
    let active = true
    api<{ item: Trip }>(`/trips/${id}`)
      .then((response) => {
        if (active) {
          setEditing(response.item)
          setFormOpen(true)
        }
      })
      .catch((caught) => {
        if (active) {
          push({ title: 'Could not open trip', description: errorMessage(caught), tone: 'error' })
        }
      })
    const next = new URLSearchParams(searchParams)
    next.delete('edit')
    setSearchParams(next, { replace: true })
    return () => {
      active = false
    }
  }, [searchParams, setSearchParams, push])

  const hasFilters = Boolean(
    search || mode || paymentStatus || vehicleId || from || to,
  )

  function clearFilters() {
    setSearchInput('')
    setMode('')
    setPaymentStatus('')
    setVehicleId('')
    setFrom('')
    setTo('')
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api(`/trips/${deleteTarget.id}`, { method: 'DELETE' })
      push({ title: 'Trip deleted' })
      setDeleteTarget(null)
      await loadTrips()
    } catch (caught) {
      push({ title: 'Could not delete trip', description: errorMessage(caught), tone: 'error' })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Trips"
        description="Fares, acting-driver days and everything your cars earned."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            Add trip
          </Button>
        }
      />

      <div className="card mb-4 p-4">
        <div className="grid gap-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              className="field pl-9"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search customer, route, owner or driver…"
            />
          </div>
          <select
            className="field"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            <option value="">All trip modes</option>
            {(Object.entries(MODE_LABELS) as [TripMode, string][]).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ),
            )}
          </select>
          <select
            className="field"
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
          >
            <option value="">All payments</option>
            <option value="PAID">Paid</option>
            <option value="PARTIAL">Partially paid</option>
            <option value="PENDING">Pending</option>
          </select>
          <select
            className="field"
            value={vehicleId}
            onChange={(event) => setVehicleId(event.target.value)}
          >
            <option value="">All vehicles</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name} · {vehicle.registrationNo}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="date"
            className="field w-auto px-2.5 py-1.5 text-xs"
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
            aria-label="From date"
          />
          <span className="text-[11px] text-ink-faint">to</span>
          <input
            type="date"
            className="field w-auto px-2.5 py-1.5 text-xs"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
            aria-label="To date"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-ink-faint hover:bg-paper hover:text-ink"
            >
              <X size={13} /> Clear filters
            </button>
          )}
          <span className="ml-auto text-[11px] text-ink-faint">
            <span className="font-semibold text-ink-soft">{total}</span>{' '}
            {total === 1 ? 'trip' : 'trips'}
          </span>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold">Could not load trips</p>
            <p className="mt-1 text-xs text-ink-soft">{error}</p>
            <Button variant="secondary" className="mt-4" onClick={loadTrips}>
              Try again
            </Button>
          </div>
        ) : trips.length === 0 ? (
          <EmptyState
            icon={Route}
            title={hasFilters ? 'No trips match these filters' : 'No trips yet'}
            description={
              hasFilters
                ? 'Try a wider date range or clear the filters.'
                : 'Log your first trip and the dashboard will start filling up.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button
                  icon={Plus}
                  onClick={() => {
                    setEditing(null)
                    setFormOpen(true)
                  }}
                >
                  Add trip
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px]">
                <thead className="border-b border-line bg-paper/50">
                  <tr>
                    <th className="table-head">Date & customer</th>
                    <th className="table-head">Trip</th>
                    <th className="table-head">Distance</th>
                    <th className="table-head text-right">Net earning</th>
                    <th className="table-head">Payment</th>
                    <th className="table-head text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {trips.map((trip) => (
                    <tr key={trip.id} className="transition hover:bg-paper/40">
                      <td className="table-cell">
                        <p className="text-xs font-semibold">
                          {trip.customerName || 'Walk-in customer'}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-faint">
                          {formatDate(trip.tripDate)}
                        </p>
                      </td>
                      <td className="table-cell">
                        <Badge tone={modeTone(trip.mode)}>
                          {MODE_SHORT[trip.mode]}
                        </Badge>
                        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-soft">
                          <MapPin size={11} className="shrink-0 text-ink-faint" />
                          <span className="max-w-[260px] truncate">
                            {[trip.startLocation, trip.endLocation]
                              .filter(Boolean)
                              .join(' → ') || '—'}
                          </span>
                        </p>
                      </td>
                      <td className="table-cell num text-xs">
                        {formatKm(trip.distanceKm)}
                      </td>
                      <td className="table-cell text-right">
                        <p className="num text-xs font-semibold">
                          {inr(trip.netEarning)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-faint">
                          gross {inr(trip.grossAmount)}
                        </p>
                      </td>
                      <td className="table-cell">
                        <Badge tone={paymentTone(trip.paymentStatus)} dot>
                          {PAYMENT_STATUS_LABELS[trip.paymentStatus]}
                        </Badge>
                        {trip.pendingAmount > 0 && (
                          <p className="num mt-1 text-[10px] text-coral">
                            {inr(trip.pendingAmount)} due
                          </p>
                        )}
                      </td>
                      <td className="table-cell text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => {
                              setEditing(trip)
                              setFormOpen(true)
                            }}
                            aria-label="Edit trip"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn hover:text-coral"
                            onClick={() => setDeleteTarget(trip)}
                            aria-label="Delete trip"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line-soft md:hidden">
              {trips.map((trip) => (
                <div key={trip.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">
                        {trip.customerName || 'Walk-in customer'}
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink-faint">
                        {formatDate(trip.tripDate)}
                      </p>
                    </div>
                    <Badge tone={paymentTone(trip.paymentStatus)} dot>
                      {PAYMENT_STATUS_LABELS[trip.paymentStatus]}
                    </Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge tone={modeTone(trip.mode)}>{MODE_SHORT[trip.mode]}</Badge>
                    <span className="text-[11px] text-ink-soft">
                      {formatKm(trip.distanceKm)}
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-ink-soft">
                    <MapPin size={11} className="shrink-0 text-ink-faint" />
                    <span className="truncate">
                      {[trip.startLocation, trip.endLocation]
                        .filter(Boolean)
                        .join(' → ') || MODE_LABELS[trip.mode]}
                    </span>
                  </p>
                  <div className="mt-3 flex items-end justify-between border-t border-line-soft pt-3">
                    <div>
                      <p className="num text-sm font-semibold">{inr(trip.netEarning)}</p>
                      <p className="text-[10px] text-ink-faint">
                        gross {inr(trip.grossAmount)}
                        {trip.pendingAmount > 0 && (
                          <span className="text-coral"> · {inr(trip.pendingAmount)} due</span>
                        )}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => {
                          setEditing(trip)
                          setFormOpen(true)
                        }}
                        aria-label="Edit trip"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn hover:text-coral"
                        onClick={() => setDeleteTarget(trip)}
                        aria-label="Delete trip"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <TripForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        vehicles={vehicles}
        trip={editing}
        onSaved={loadTrips}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete this trip?"
        description={
          deleteTarget
            ? `The trip for ${deleteTarget.customerName || 'this customer'} on ${formatDate(deleteTarget.tripDate)} will be removed. Linked expenses stay in the ledger.`
            : ''
        }
      />
    </div>
  )
}
