import {
  CarFront,
  Fuel,
  Gauge,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import {
  cn,
  formatKm,
  FUEL_LABELS,
  inr,
  OWNERSHIP_LABELS,
  VEHICLE_STATUS_LABELS,
} from '../lib/format'
import type { Vehicle } from '../types'
import { ConfirmDialog } from '../components/Modal'
import { VehicleForm } from '../components/VehicleForm'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Spinner,
} from '../components/ui'

export default function VehiclesPage() {
  const { push } = useToast()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api<{ items: Vehicle[] }>('/vehicles')
      setVehicles(response.items)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api(`/vehicles/${deleteTarget.id}`, { method: 'DELETE' })
      push({ title: 'Vehicle removed' })
      setDeleteTarget(null)
      await load()
    } catch (caught) {
      push({
        title: 'Could not remove vehicle',
        description: errorMessage(caught),
        tone: 'error',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Garage"
        title="Vehicles"
        description="Your cars, their running costs and what each one actually earns."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            Add vehicle
          </Button>
        }
      />

      {loading ? (
        <div className="card">
          <Spinner />
        </div>
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-semibold">Could not load vehicles</p>
          <p className="mt-1 text-xs text-ink-soft">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={CarFront}
            title="No vehicles in the garage"
            description="Add your car to link trips, fuel bills and service history to it."
            action={
              <Button
                icon={Plus}
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                Add your first vehicle
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {vehicles.map((vehicle) => (
            <article key={vehicle.id} className="card overflow-hidden">
              <div className="relative overflow-hidden bg-[#12201c] p-5 text-white">
                <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#0e7c66]/35 blur-2xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#7fd6bd]">
                    <CarFront size={19} />
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em]',
                      vehicle.status === 'ACTIVE'
                        ? 'bg-[#7fd6bd]/15 text-[#9ae3ce]'
                        : 'bg-amber/20 text-amber',
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        vehicle.status === 'ACTIVE' ? 'bg-[#7fd6bd]' : 'bg-amber',
                      )}
                    />
                    {VEHICLE_STATUS_LABELS[vehicle.status]}
                  </span>
                </div>
                <h2 className="relative mt-4 text-xl font-extrabold tracking-[-0.035em]">
                  {vehicle.name}
                </h2>
                <p className="relative mt-1 font-mono text-[11px] tracking-[0.08em] text-white/50">
                  {vehicle.registrationNo}
                </p>
                <p className="relative mt-3 text-[11px] text-white/45">
                  {vehicle.make} {vehicle.model} · {vehicle.year} ·{' '}
                  {FUEL_LABELS[vehicle.fuelType]} · {OWNERSHIP_LABELS[vehicle.ownership]}
                </p>
              </div>

              <div className="p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-paper px-3 py-2.5">
                    <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                      <Gauge size={11} /> Odometer
                    </p>
                    <p className="num mt-1 text-xs font-medium">
                      {formatKm(vehicle.currentOdometer)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-paper px-3 py-2.5">
                    <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                      <Fuel size={11} /> Rate
                    </p>
                    <p className="num mt-1 text-xs font-medium">
                      ₹{vehicle.ratePerKm}/km
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line-soft pt-3">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                      Trips
                    </p>
                    <p className="num mt-1 text-xs font-medium">
                      {vehicle.stats.trips}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                      Net earned
                    </p>
                    <p className="num mt-1 text-xs font-medium">
                      {inr(vehicle.stats.netEarnings)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                      Net profit
                    </p>
                    <p
                      className={cn(
                        'num mt-1 text-xs font-medium',
                        vehicle.stats.netProfit >= 0 ? 'text-brand' : 'text-coral',
                      )}
                    >
                      {inr(vehicle.stats.netProfit)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line-soft pt-3">
                  <p className="text-[10px] text-ink-faint">
                    {formatKm(vehicle.stats.distanceKm)} · {inr(vehicle.stats.expenses)}{' '}
                    expenses
                  </p>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setEditing(vehicle)
                        setFormOpen(true)
                      }}
                      aria-label="Edit vehicle"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn hover:text-coral"
                      onClick={() => setDeleteTarget(vehicle)}
                      aria-label="Delete vehicle"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          <button
            type="button"
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-line bg-white/40 p-6 text-center transition hover:border-brand hover:bg-white"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">
              <Plus size={20} />
            </span>
            <span>
              <span className="block text-sm font-bold text-ink">Add another vehicle</span>
              <span className="mt-1 block text-xs text-ink-faint">
                Keep separate running costs for each car.
              </span>
            </span>
          </button>
        </div>
      )}

      <VehicleForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        vehicle={editing}
        onSaved={load}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove this vehicle?"
        description={
          deleteTarget
            ? `${deleteTarget.name} (${deleteTarget.registrationNo}) will be removed. Its maintenance records will be deleted too; trips and expenses stay in the ledger without a vehicle link.`
            : ''
        }
        confirmLabel="Remove vehicle"
      />
    </div>
  )
}
