import { useEffect, useState, type FormEvent } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import { inr, MAINTENANCE_LABELS, todayISO } from '../lib/format'
import type {
  MaintenanceRecord,
  MaintenanceType,
  VehicleOption,
} from '../types'
import { Modal } from './Modal'
import { Button, Field } from './ui'

type FormState = {
  vehicleId: string
  type: MaintenanceType
  description: string
  cost: string
  odometer: string
  performedAt: string
  nextDueDate: string
  nextDueOdometer: string
  notes: string
}

function text(value: number | null | undefined) {
  return value === null || value === undefined || value === 0 ? '' : String(value)
}

function buildInitial(
  record: MaintenanceRecord | null,
  vehicles: VehicleOption[],
): FormState {
  return {
    vehicleId: record?.vehicleId ?? vehicles[0]?.id ?? '',
    type: record?.type ?? 'SERVICE',
    description: record?.description ?? '',
    cost: text(record?.cost),
    odometer: text(record?.odometer),
    performedAt: record?.performedAt?.slice(0, 10) ?? todayISO(),
    nextDueDate: record?.nextDueDate?.slice(0, 10) ?? '',
    nextDueOdometer: text(record?.nextDueOdometer),
    notes: record?.notes ?? '',
  }
}

function numberValue(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

export function MaintenanceForm({
  open,
  onClose,
  vehicles,
  record,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  vehicles: VehicleOption[]
  record: MaintenanceRecord | null
  onSaved: () => void
}) {
  const { push } = useToast()
  const [form, setForm] = useState<FormState>(() => buildInitial(record, vehicles))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setForm(buildInitial(record, vehicles))
      setError('')
    }
  }, [open, record, vehicles])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!form.vehicleId) {
      setError('Select a vehicle.')
      return
    }
    if (form.description.trim().length < 2) {
      setError('Describe the work that was done.')
      return
    }

    const cost = numberValue(form.cost)
    const body = {
      vehicleId: form.vehicleId,
      type: form.type,
      description: form.description.trim(),
      cost,
      odometer: form.odometer ? Number.parseInt(form.odometer, 10) : null,
      performedAt: form.performedAt,
      nextDueDate: form.nextDueDate || null,
      nextDueOdometer: form.nextDueOdometer
        ? Number.parseInt(form.nextDueOdometer, 10)
        : null,
      notes: form.notes.trim() || null,
    }

    setSaving(true)
    try {
      if (record) {
        await api(`/maintenance/${record.id}`, { method: 'PUT', body })
        push({ title: 'Maintenance updated' })
      } else {
        await api('/maintenance', { method: 'POST', body })
        push({
          title: 'Maintenance logged',
          description:
            cost > 0
              ? `${inr(cost)} also added to expenses.`
              : 'Service history saved.',
        })
      }
      onSaved()
      onClose()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={record ? 'Edit maintenance' : 'Log maintenance'}
      description="Service history, costs and the next due date in one place."
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="maintenance-form" loading={saving}>
            {record ? 'Save changes' : 'Save record'}
          </Button>
        </div>
      }
    >
      <form id="maintenance-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Vehicle" required>
            <select
              className="field"
              value={form.vehicleId}
              onChange={(event) => set('vehicleId', event.target.value)}
            >
              <option value="">Select a vehicle</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.name} · {vehicle.registrationNo}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type">
            <select
              className="field"
              value={form.type}
              onChange={(event) =>
                set('type', event.target.value as MaintenanceType)
              }
            >
              {Object.entries(MAINTENANCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description" required>
          <input
            className="field"
            value={form.description}
            onChange={(event) => set('description', event.target.value)}
            placeholder="Periodic service · oil, filters, brake check"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Cost (₹)" hint="Also recorded as an expense.">
            <input
              type="number"
              min="0"
              step="0.01"
              className="field"
              value={form.cost}
              onChange={(event) => set('cost', event.target.value)}
              placeholder="4850"
            />
          </Field>
          <Field label="Odometer (km)">
            <input
              type="number"
              min="0"
              className="field"
              value={form.odometer}
              onChange={(event) => set('odometer', event.target.value)}
              placeholder="67500"
            />
          </Field>
          <Field label="Date" required>
            <input
              type="date"
              className="field"
              value={form.performedAt}
              max={todayISO()}
              onChange={(event) => set('performedAt', event.target.value)}
            />
          </Field>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-soft">
            Next service reminder
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Next due date">
              <input
                type="date"
                className="field"
                value={form.nextDueDate}
                onChange={(event) => set('nextDueDate', event.target.value)}
              />
            </Field>
            <Field label="Next due odometer">
              <input
                type="number"
                min="0"
                className="field"
                value={form.nextDueOdometer}
                onChange={(event) => set('nextDueOdometer', event.target.value)}
                placeholder="72500"
              />
            </Field>
          </div>
        </div>

        <Field label="Notes">
          <textarea
            className="field min-h-20 resize-y"
            value={form.notes}
            onChange={(event) => set('notes', event.target.value)}
            placeholder="Synthetic oil, air filter replaced…"
          />
        </Field>

        {error && (
          <div className="rounded-xl border border-coral/20 bg-coral-soft px-3.5 py-3 text-xs font-medium leading-relaxed text-coral">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}
