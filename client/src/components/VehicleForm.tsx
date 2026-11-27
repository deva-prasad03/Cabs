import { useEffect, useState, type FormEvent } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import { FUEL_LABELS, OWNERSHIP_LABELS, VEHICLE_STATUS_LABELS } from '../lib/format'
import type {
  FuelType,
  Ownership,
  Vehicle,
  VehicleStatus,
} from '../types'
import { Modal } from './Modal'
import { Button, Field } from './ui'

type FormState = {
  name: string
  make: string
  model: string
  year: string
  registrationNo: string
  fuelType: FuelType
  ownership: Ownership
  currentOdometer: string
  ratePerKm: string
  baseFare: string
  status: VehicleStatus
  notes: string
}

function buildInitial(vehicle: Vehicle | null): FormState {
  return {
    name: vehicle?.name ?? '',
    make: vehicle?.make ?? '',
    model: vehicle?.model ?? '',
    year: vehicle ? String(vehicle.year) : String(new Date().getFullYear()),
    registrationNo: vehicle?.registrationNo ?? '',
    fuelType: vehicle?.fuelType ?? 'PETROL',
    ownership: vehicle?.ownership ?? 'OWNED',
    currentOdometer: vehicle ? String(vehicle.currentOdometer) : '',
    ratePerKm: vehicle ? String(vehicle.ratePerKm) : '',
    baseFare: vehicle ? String(vehicle.baseFare) : '',
    status: vehicle?.status ?? 'ACTIVE',
    notes: vehicle?.notes ?? '',
  }
}

function numberValue(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

export function VehicleForm({
  open,
  onClose,
  vehicle,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  vehicle: Vehicle | null
  onSaved: () => void
}) {
  const { push } = useToast()
  const [form, setForm] = useState<FormState>(() => buildInitial(vehicle))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setForm(buildInitial(vehicle))
      setError('')
    }
  }, [open, vehicle])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!form.name.trim() || !form.make.trim() || !form.model.trim()) {
      setError('Name, make and model are required.')
      return
    }
    if (!form.registrationNo.trim()) {
      setError('Enter the registration number.')
      return
    }

    const body = {
      name: form.name.trim(),
      make: form.make.trim(),
      model: form.model.trim(),
      year: numberValue(form.year) || new Date().getFullYear(),
      registrationNo: form.registrationNo.trim().toUpperCase(),
      fuelType: form.fuelType,
      ownership: form.ownership,
      currentOdometer: Math.round(numberValue(form.currentOdometer)),
      ratePerKm: numberValue(form.ratePerKm),
      baseFare: numberValue(form.baseFare),
      status: form.status,
      notes: form.notes.trim() || null,
    }

    setSaving(true)
    try {
      if (vehicle) {
        await api(`/vehicles/${vehicle.id}`, { method: 'PATCH', body })
        push({ title: 'Vehicle updated' })
      } else {
        await api('/vehicles', { method: 'POST', body })
        push({ title: 'Vehicle added', description: 'It is ready for trips and expenses.' })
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
      title={vehicle ? 'Edit vehicle' : 'Add a vehicle'}
      description="Set the default rate per kilometre and base fare for quick trip entry."
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="vehicle-form" loading={saving}>
            {vehicle ? 'Save changes' : 'Add vehicle'}
          </Button>
        </div>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nickname" required hint="How you refer to it day to day.">
            <input
              className="field"
              value={form.name}
              onChange={(event) => set('name', event.target.value)}
              placeholder="Swift Dzire"
            />
          </Field>
          <Field label="Registration number" required>
            <input
              className="field uppercase"
              value={form.registrationNo}
              onChange={(event) => set('registrationNo', event.target.value)}
              placeholder="TN09CK4821"
            />
          </Field>
          <Field label="Make" required>
            <input
              className="field"
              value={form.make}
              onChange={(event) => set('make', event.target.value)}
              placeholder="Maruti Suzuki"
            />
          </Field>
          <Field label="Model" required>
            <input
              className="field"
              value={form.model}
              onChange={(event) => set('model', event.target.value)}
              placeholder="Dzire VXi"
            />
          </Field>
          <Field label="Year">
            <input
              type="number"
              min="1980"
              max="2100"
              className="field"
              value={form.year}
              onChange={(event) => set('year', event.target.value)}
            />
          </Field>
          <Field label="Fuel type">
            <select
              className="field"
              value={form.fuelType}
              onChange={(event) => set('fuelType', event.target.value as FuelType)}
            >
              {Object.entries(FUEL_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Ownership">
            <select
              className="field"
              value={form.ownership}
              onChange={(event) =>
                set('ownership', event.target.value as Ownership)
              }
            >
              {Object.entries(OWNERSHIP_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              className="field"
              value={form.status}
              onChange={(event) =>
                set('status', event.target.value as VehicleStatus)
              }
            >
              {Object.entries(VEHICLE_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Current odometer (km)">
            <input
              type="number"
              min="0"
              className="field"
              value={form.currentOdometer}
              onChange={(event) => set('currentOdometer', event.target.value)}
              placeholder="68420"
            />
          </Field>
          <Field label="Rate per km (₹)">
            <input
              type="number"
              min="0"
              step="0.01"
              className="field"
              value={form.ratePerKm}
              onChange={(event) => set('ratePerKm', event.target.value)}
              placeholder="18"
            />
          </Field>
          <Field label="Base fare (₹)">
            <input
              type="number"
              min="0"
              step="0.01"
              className="field"
              value={form.baseFare}
              onChange={(event) => set('baseFare', event.target.value)}
              placeholder="120"
            />
          </Field>
        </div>

        <Field label="Notes">
          <textarea
            className="field min-h-20 resize-y"
            value={form.notes}
            onChange={(event) => set('notes', event.target.value)}
            placeholder="Serviced every 5,000 km. EMI on the 5th."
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
