import {
  CalendarClock,
  Gauge,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import {
  cn,
  daysUntil,
  formatDate,
  formatKm,
  inr,
  MAINTENANCE_LABELS,
} from '../lib/format'
import type { MaintenanceRecord, Vehicle } from '../types'
import { ConfirmDialog } from '../components/Modal'
import { MaintenanceForm } from '../components/MaintenanceForm'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Spinner,
} from '../components/ui'

export default function MaintenancePage() {
  const { push } = useToast()
  const [records, setRecords] = useState<MaintenanceRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<MaintenanceRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MaintenanceRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [maintenanceResponse, vehicleResponse] = await Promise.all([
        api<{ items: MaintenanceRecord[] }>('/maintenance'),
        api<{ items: Vehicle[] }>('/vehicles'),
      ])
      setRecords(maintenanceResponse.items)
      setVehicles(vehicleResponse.items)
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
      await api(`/maintenance/${deleteTarget.id}`, { method: 'DELETE' })
      push({ title: 'Maintenance record deleted' })
      setDeleteTarget(null)
      await load()
    } catch (caught) {
      push({
        title: 'Could not delete record',
        description: errorMessage(caught),
        tone: 'error',
      })
    } finally {
      setDeleting(false)
    }
  }

  const vehicleOptions = vehicles.map((vehicle) => ({
    id: vehicle.id,
    name: vehicle.name,
    registrationNo: vehicle.registrationNo,
  }))

  const totalSpent = records.reduce((sum, record) => sum + record.cost, 0)
  const lastRecord = records[0]

  const upcoming = records
    .map((record) => {
      const vehicle = vehicles.find((item) => item.id === record.vehicleId)
      const dateDays = daysUntil(record.nextDueDate)
      const odometerRemaining =
        record.nextDueOdometer !== null && vehicle
          ? record.nextDueOdometer - vehicle.currentOdometer
          : null
      const relevant =
        (dateDays !== null && dateDays <= 30) ||
        (odometerRemaining !== null && odometerRemaining <= 500)
      return { record, vehicle, dateDays, odometerRemaining, relevant }
    })
    .filter((item) => item.relevant)
    .sort((a, b) => {
      const aDays = a.dateDays ?? 9999
      const bDays = b.dateDays ?? 9999
      return aDays - bDays
    })

  return (
    <div>
      <PageHeader
        eyebrow="Garage"
        title="Maintenance"
        description="Service history, repair costs and what is due next."
        actions={
          <Button
            icon={Plus}
            disabled={vehicles.length === 0}
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            Log maintenance
          </Button>
        }
      />

      {vehicles.length === 0 && !loading && (
        <div className="card mb-4 flex flex-col items-start justify-between gap-3 border-amber/30 bg-amber-soft p-4 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-[#7f5a1a]">
            Add a vehicle before logging service records, so costs and reminders
            have somewhere to live.
          </p>
          <Link
            to="/vehicles"
            className="shrink-0 text-xs font-bold text-[#7f5a1a] underline"
          >
            Go to Vehicles
          </Link>
        </div>
      )}

      {loading ? (
        <div className="card">
          <Spinner />
        </div>
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-semibold">Could not load maintenance</p>
          <p className="mt-1 text-xs text-ink-soft">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Total spent',
                value: inr(totalSpent),
                hint: `${records.length} records`,
                icon: Wrench,
              },
              {
                label: 'Due soon',
                value: String(upcoming.length),
                hint: 'Next 30 days or 500 km',
                icon: CalendarClock,
              },
              {
                label: 'Last service',
                value: lastRecord ? formatDate(lastRecord.performedAt) : '—',
                hint: lastRecord ? lastRecord.vehicle?.name ?? '—' : 'No records yet',
                icon: Gauge,
              },
              {
                label: 'Vehicles covered',
                value: String(vehicles.length),
                hint: 'Active garage',
                icon: Wrench,
              },
            ].map((item) => (
              <div key={item.label} className="card p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink-faint">
                    {item.label}
                  </p>
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-ink-faint">
                    <item.icon size={15} />
                  </span>
                </div>
                <p className="num mt-2 truncate text-lg font-medium tracking-[-0.03em]">
                  {item.value}
                </p>
                <p className="mt-1 text-[10px] text-ink-faint">{item.hint}</p>
              </div>
            ))}
          </div>

          {upcoming.length > 0 && (
            <section className="card overflow-hidden">
              <div className="border-b border-line-soft px-5 py-4">
                <h2 className="text-[15px] font-bold tracking-[-0.02em]">
                  Coming up
                </h2>
                <p className="mt-1 text-xs text-ink-faint">
                  Services that are due by date or odometer.
                </p>
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {upcoming.map(({ record, dateDays, odometerRemaining }) => {
                  const overdue =
                    (dateDays !== null && dateDays < 0) ||
                    (odometerRemaining !== null && odometerRemaining <= 0)
                  return (
                    <button
                      key={record.id}
                      type="button"
                      onClick={() => {
                        setEditing(record)
                        setFormOpen(true)
                      }}
                      className={cn(
                        'rounded-2xl border p-4 text-left transition hover:border-brand/40',
                        overdue
                          ? 'border-coral/25 bg-coral-soft/40'
                          : 'border-amber/25 bg-amber-soft/40',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={cn(
                            'grid h-8 w-8 place-items-center rounded-lg',
                            overdue
                              ? 'bg-coral-soft text-coral'
                              : 'bg-amber-soft text-[#a06c1d]',
                          )}
                        >
                          <Wrench size={15} />
                        </span>
                        <Badge tone={overdue ? 'coral' : 'amber'} dot>
                          {overdue ? 'Overdue' : 'Due soon'}
                        </Badge>
                      </div>
                      <p className="mt-3 text-xs font-semibold leading-snug text-ink">
                        {record.description}
                      </p>
                      <p className="mt-1 text-[10px] text-ink-faint">
                        {record.vehicle?.name} · {record.vehicle?.registrationNo}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-medium text-ink-soft">
                        {record.nextDueDate && (
                          <span>
                            {dateDays !== null && dateDays < 0
                              ? `${Math.abs(dateDays)}d overdue`
                              : `Due ${formatDate(record.nextDueDate)}`}
                          </span>
                        )}
                        {odometerRemaining !== null && (
                          <span>
                            {odometerRemaining <= 0
                              ? `${formatKm(Math.abs(odometerRemaining))} past due`
                              : `${formatKm(odometerRemaining)} left`}
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
              <div>
                <h2 className="text-[15px] font-bold tracking-[-0.02em]">History</h2>
                <p className="mt-1 text-xs text-ink-faint">
                  Every service and repair, newest first.
                </p>
              </div>
            </div>

            {records.length === 0 ? (
              <EmptyState
                icon={Wrench}
                title="No maintenance records yet"
                description="Log a service to keep the car’s history and costs together."
                action={
                  vehicles.length > 0 ? (
                    <Button
                      icon={Plus}
                      onClick={() => {
                        setEditing(null)
                        setFormOpen(true)
                      }}
                    >
                      Log maintenance
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[820px]">
                    <thead className="border-b border-line bg-paper/50">
                      <tr>
                        <th className="table-head">Date</th>
                        <th className="table-head">Vehicle</th>
                        <th className="table-head">Work</th>
                        <th className="table-head text-right">Cost</th>
                        <th className="table-head">Next due</th>
                        <th className="table-head text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {records.map((record) => (
                        <tr key={record.id} className="transition hover:bg-paper/40">
                          <td className="table-cell text-xs">
                            {formatDate(record.performedAt)}
                          </td>
                          <td className="table-cell">
                            <p className="text-xs font-semibold">
                              {record.vehicle?.name}
                            </p>
                            <p className="mt-0.5 text-[10px] text-ink-faint">
                              {record.vehicle?.registrationNo}
                            </p>
                          </td>
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              <Badge tone="neutral">
                                {MAINTENANCE_LABELS[record.type]}
                              </Badge>
                              <span className="max-w-[260px] truncate text-xs text-ink-soft">
                                {record.description}
                              </span>
                            </div>
                          </td>
                          <td className="table-cell num text-right text-xs font-semibold">
                            {inr(record.cost)}
                          </td>
                          <td className="table-cell text-[11px] text-ink-soft">
                            {record.nextDueDate
                              ? formatDate(record.nextDueDate)
                              : '—'}
                            {record.nextDueOdometer && (
                              <p className="mt-0.5 text-[10px] text-ink-faint">
                                at {formatKm(record.nextDueOdometer)}
                              </p>
                            )}
                          </td>
                          <td className="table-cell text-right">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                className="icon-btn"
                                onClick={() => {
                                  setEditing(record)
                                  setFormOpen(true)
                                }}
                                aria-label="Edit maintenance"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn hover:text-coral"
                                onClick={() => setDeleteTarget(record)}
                                aria-label="Delete maintenance"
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
                  {records.map((record) => (
                    <div key={record.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold">
                            {record.vehicle?.name}
                          </p>
                          <p className="mt-0.5 text-[10px] text-ink-faint">
                            {formatDate(record.performedAt)} ·{' '}
                            {MAINTENANCE_LABELS[record.type]}
                          </p>
                        </div>
                        <p className="num text-sm font-semibold">{inr(record.cost)}</p>
                      </div>
                      <p className="mt-2 text-[11px] text-ink-soft">
                        {record.description}
                      </p>
                      {record.nextDueDate && (
                        <p className="mt-1 text-[10px] text-ink-faint">
                          Next due {formatDate(record.nextDueDate)}
                        </p>
                      )}
                      <div className="mt-3 flex justify-end gap-1 border-t border-line-soft pt-2">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => {
                            setEditing(record)
                            setFormOpen(true)
                          }}
                          aria-label="Edit maintenance"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn hover:text-coral"
                          onClick={() => setDeleteTarget(record)}
                          aria-label="Delete maintenance"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <MaintenanceForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        vehicles={vehicleOptions}
        record={editing}
        onSaved={load}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete this maintenance record?"
        description={
          deleteTarget
            ? `${deleteTarget.description} on ${formatDate(deleteTarget.performedAt)} will be removed. The linked expense of ${inr(deleteTarget.cost)} will also be deleted from the ledger.`
            : ''
        }
      />
    </div>
  )
}
