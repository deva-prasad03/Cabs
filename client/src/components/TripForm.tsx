import {
  CarFront,
  Check,
  MapPin,
  Route,
  Users,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import {
  cn,
  inr,
  MODE_DESCRIPTIONS,
  MODE_LABELS,
  todayISO,
} from '../lib/format'
import type {
  PaymentMethod,
  Trip,
  TripMode,
  VehicleOption,
} from '../types'
import { Modal } from './Modal'
import { Button, Field } from './ui'

type FormState = {
  mode: TripMode
  tripDate: string
  customerName: string
  customerPhone: string
  vehicleId: string
  startLocation: string
  endLocation: string
  startOdometer: string
  endOdometer: string
  distanceKm: string
  fareAmount: string
  tipAmount: string
  tollAmount: string
  parkingAmount: string
  otherCharges: string
  discount: string
  driverFee: string
  paidInFull: boolean
  amountReceived: string
  paymentMethod: PaymentMethod
  hiredDriverName: string
  externalVehicle: string
  vehicleOwner: string
  notes: string
}

function text(value: number | null | undefined) {
  return value === null || value === undefined || value === 0 ? '' : String(value)
}

function amount(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

function whole(value: string) {
  if (!value.trim()) return null
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? parsed : null
}

function buildInitial(trip: Trip | null, vehicles: VehicleOption[]): FormState {
  return {
    mode: trip?.mode ?? 'OWN_VEHICLE_SELF',
    tripDate: trip?.tripDate?.slice(0, 10) ?? todayISO(),
    customerName: trip?.customerName ?? '',
    customerPhone: trip?.customerPhone ?? '',
    vehicleId: trip?.vehicleId ?? vehicles[0]?.id ?? '',
    startLocation: trip?.startLocation ?? '',
    endLocation: trip?.endLocation ?? '',
    startOdometer: text(trip?.startOdometer),
    endOdometer: text(trip?.endOdometer),
    distanceKm: text(trip?.distanceKm),
    fareAmount: text(trip?.fareAmount),
    tipAmount: text(trip?.tipAmount),
    tollAmount: text(trip?.tollAmount),
    parkingAmount: text(trip?.parkingAmount),
    otherCharges: text(trip?.otherCharges),
    discount: text(trip?.discount),
    driverFee: text(trip?.driverFee),
    paidInFull: trip ? trip.pendingAmount <= 0 : true,
    amountReceived: text(trip?.amountReceived),
    paymentMethod: trip?.paymentMethod ?? 'UPI',
    hiredDriverName: trip?.hiredDriverName ?? '',
    externalVehicle: trip?.externalVehicle ?? '',
    vehicleOwner: trip?.vehicleOwner ?? '',
    notes: trip?.notes ?? '',
  }
}

const modes: { value: TripMode; icon: typeof CarFront }[] = [
  { value: 'OWN_VEHICLE_SELF', icon: CarFront },
  { value: 'OWN_VEHICLE_HIRED_DRIVER', icon: Users },
  { value: 'OTHER_VEHICLE_SELF', icon: Route },
]

export function TripForm({
  open,
  onClose,
  vehicles,
  trip,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  vehicles: VehicleOption[]
  trip: Trip | null
  onSaved: () => void
}) {
  const { push } = useToast()
  const [form, setForm] = useState<FormState>(() => buildInitial(trip, vehicles))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setForm(buildInitial(trip, vehicles))
      setError('')
    }
  }, [open, trip, vehicles])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const gross = Math.max(
    0,
    amount(form.fareAmount) +
      amount(form.tipAmount) +
      amount(form.tollAmount) +
      amount(form.parkingAmount) +
      amount(form.otherCharges) -
      amount(form.discount),
  )
  const received = form.paidInFull
    ? gross
    : Math.min(gross, amount(form.amountReceived))
  const pending = Math.max(0, Math.round((gross - received) * 100) / 100)

  function updateOdometer(key: 'startOdometer' | 'endOdometer', value: string) {
    setForm((current) => {
      const next = { ...current, [key]: value }
      const start = Number(next.startOdometer)
      const end = Number(next.endOdometer)
      if (next.startOdometer && next.endOdometer && end >= start) {
        next.distanceKm = String(end - start)
      }
      return next
    })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!form.tripDate) {
      setError('Choose the trip date.')
      return
    }
    if (form.mode !== 'OTHER_VEHICLE_SELF' && !form.vehicleId) {
      setError('Select the vehicle you used. Add one from the Vehicles page first.')
      return
    }
    if (form.mode === 'OWN_VEHICLE_HIRED_DRIVER' && !form.hiredDriverName.trim()) {
      setError('Enter the hired driver’s name.')
      return
    }
    if (form.mode === 'OTHER_VEHICLE_SELF' && !form.externalVehicle.trim()) {
      setError('Describe the vehicle you drove.')
      return
    }
    const startOdometer = whole(form.startOdometer)
    const endOdometer = whole(form.endOdometer)
    if (
      startOdometer !== null &&
      endOdometer !== null &&
      endOdometer < startOdometer
    ) {
      setError('End odometer must be greater than start odometer.')
      return
    }

    const distanceKm =
      startOdometer !== null && endOdometer !== null
        ? endOdometer - startOdometer
        : amount(form.distanceKm)

    const body = {
      vehicleId: form.mode === 'OTHER_VEHICLE_SELF' ? null : form.vehicleId,
      mode: form.mode,
      status: 'COMPLETED',
      tripDate: form.tripDate,
      customerName: form.customerName.trim() || null,
      customerPhone: form.customerPhone.trim() || null,
      startLocation: form.startLocation.trim() || null,
      endLocation: form.endLocation.trim() || null,
      startOdometer,
      endOdometer,
      distanceKm,
      fareAmount: amount(form.fareAmount),
      tipAmount: amount(form.tipAmount),
      tollAmount: amount(form.tollAmount),
      parkingAmount: amount(form.parkingAmount),
      otherCharges: amount(form.otherCharges),
      discount: amount(form.discount),
      driverFee:
        form.mode === 'OWN_VEHICLE_HIRED_DRIVER'
          ? amount(form.driverFee)
          : 0,
      amountReceived: received,
      paymentMethod: form.paymentMethod,
      hiredDriverName:
        form.mode === 'OWN_VEHICLE_HIRED_DRIVER'
          ? form.hiredDriverName.trim()
          : null,
      externalVehicle:
        form.mode === 'OTHER_VEHICLE_SELF' ? form.externalVehicle.trim() : null,
      vehicleOwner:
        form.mode === 'OTHER_VEHICLE_SELF' ? form.vehicleOwner.trim() || null : null,
      notes: form.notes.trim() || null,
    }

    setSaving(true)
    try {
      if (trip) {
        await api(`/trips/${trip.id}`, { method: 'PUT', body })
        push({ title: 'Trip updated', description: 'Your ledger has been recalculated.' })
      } else {
        await api('/trips', { method: 'POST', body })
        push({ title: 'Trip saved', description: `${inr(gross)} added to your ledger.` })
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
      title={trip ? 'Edit trip' : 'Log a trip'}
      description="Track the fare, the distance and exactly what you took home."
      size="xl"
      footer={
        <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-center gap-4 text-[11px] text-ink-faint sm:justify-start">
            <span>
              Gross <span className="num font-semibold text-ink">{inr(gross)}</span>
            </span>
            <span>
              Pending{' '}
              <span
                className={cn(
                  'num font-semibold',
                  pending > 0 ? 'text-coral' : 'text-brand',
                )}
              >
                {inr(pending)}
              </span>
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={saving}
              className="flex-1 sm:flex-none"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="trip-form"
              loading={saving}
              className="flex-1 sm:flex-none"
            >
              {trip ? 'Save changes' : 'Save trip'}
            </Button>
          </div>
        </div>
      }
    >
      <form id="trip-form" onSubmit={handleSubmit} className="space-y-7">
        <section>
          <p className="label">How was this trip worked?</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {modes.map((mode) => {
              const Icon = mode.icon
              const active = form.mode === mode.value
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => set('mode', mode.value)}
                  className={cn(
                    'rounded-2xl border p-3.5 text-left transition',
                    active
                      ? 'border-brand bg-brand-soft/60 ring-1 ring-brand/20'
                      : 'border-line bg-white hover:border-ink/20',
                  )}
                >
                  <span
                    className={cn(
                      'grid h-8 w-8 place-items-center rounded-lg',
                      active ? 'bg-brand text-white' : 'bg-paper text-ink-faint',
                    )}
                  >
                    <Icon size={16} />
                  </span>
                  <span className="mt-2.5 block text-[11px] font-bold leading-tight text-ink">
                    {MODE_LABELS[mode.value]}
                  </span>
                  <span className="mt-1 block text-[10px] leading-snug text-ink-faint">
                    {MODE_DESCRIPTIONS[mode.value]}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">
            Trip details
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Date" required>
              <input
                type="date"
                className="field"
                value={form.tripDate}
                onChange={(event) => set('tripDate', event.target.value)}
                max={todayISO()}
              />
            </Field>
            <Field label="Customer">
              <input
                className="field"
                value={form.customerName}
                onChange={(event) => set('customerName', event.target.value)}
                placeholder="Priya Raman"
              />
            </Field>
            <Field label="Phone">
              <input
                className="field"
                value={form.customerPhone}
                onChange={(event) => set('customerPhone', event.target.value)}
                placeholder="+91 98400 12345"
              />
            </Field>

            {form.mode !== 'OTHER_VEHICLE_SELF' ? (
              <Field label="Your vehicle" required>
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
            ) : (
              <>
                <Field label="Vehicle you drove" required>
                  <input
                    className="field"
                    value={form.externalVehicle}
                    onChange={(event) => set('externalVehicle', event.target.value)}
                    placeholder="Honda City · TN 07 CD 8891"
                  />
                </Field>
                <Field label="Vehicle owner">
                  <input
                    className="field"
                    value={form.vehicleOwner}
                    onChange={(event) => set('vehicleOwner', event.target.value)}
                    placeholder="Ramesh"
                  />
                </Field>
              </>
            )}

            {form.mode === 'OWN_VEHICLE_HIRED_DRIVER' && (
              <Field label="Hired driver" required>
                <input
                  className="field"
                  value={form.hiredDriverName}
                  onChange={(event) => set('hiredDriverName', event.target.value)}
                  placeholder="Murugan"
                />
              </Field>
            )}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Pickup">
              <div className="relative">
                <MapPin
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                />
                <input
                  className="field pl-9"
                  value={form.startLocation}
                  onChange={(event) => set('startLocation', event.target.value)}
                  placeholder="T. Nagar"
                />
              </div>
            </Field>
            <Field label="Drop">
              <div className="relative">
                <MapPin
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
                />
                <input
                  className="field pl-9"
                  value={form.endLocation}
                  onChange={(event) => set('endLocation', event.target.value)}
                  placeholder="Anna Nagar"
                />
              </div>
            </Field>
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">
            Distance
          </h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Start odometer" hint="Optional">
              <input
                type="number"
                min="0"
                className="field"
                value={form.startOdometer}
                onChange={(event) => updateOdometer('startOdometer', event.target.value)}
                placeholder="68420"
              />
            </Field>
            <Field label="End odometer" hint="Optional">
              <input
                type="number"
                min="0"
                className="field"
                value={form.endOdometer}
                onChange={(event) => updateOdometer('endOdometer', event.target.value)}
                placeholder="68507"
              />
            </Field>
            <Field label="Distance (km)" hint="Auto-fills from odometers">
              <input
                type="number"
                min="0"
                step="0.1"
                className="field"
                value={form.distanceKm}
                onChange={(event) => set('distanceKm', event.target.value)}
                placeholder="87"
              />
            </Field>
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">
            Money
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Fare">
              <input
                type="number"
                min="0"
                className="field"
                value={form.fareAmount}
                onChange={(event) => set('fareAmount', event.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Tip">
              <input
                type="number"
                min="0"
                className="field"
                value={form.tipAmount}
                onChange={(event) => set('tipAmount', event.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Toll">
              <input
                type="number"
                min="0"
                className="field"
                value={form.tollAmount}
                onChange={(event) => set('tollAmount', event.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Parking">
              <input
                type="number"
                min="0"
                className="field"
                value={form.parkingAmount}
                onChange={(event) => set('parkingAmount', event.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Other charges">
              <input
                type="number"
                min="0"
                className="field"
                value={form.otherCharges}
                onChange={(event) => set('otherCharges', event.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Discount">
              <input
                type="number"
                min="0"
                className="field"
                value={form.discount}
                onChange={(event) => set('discount', event.target.value)}
                placeholder="0"
              />
            </Field>
            {form.mode === 'OWN_VEHICLE_HIRED_DRIVER' && (
              <Field label="Driver fee" hint="Paid to the hired driver">
                <input
                  type="number"
                  min="0"
                  className="field"
                  value={form.driverFee}
                  onChange={(event) => set('driverFee', event.target.value)}
                  placeholder="700"
                />
              </Field>
            )}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-white p-3">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                Gross
              </p>
              <p className="num mt-1 text-sm font-medium">{inr(gross)}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                Received
              </p>
              <p className="num mt-1 text-sm font-medium text-brand">{inr(received)}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                Pending
              </p>
              <p
                className={cn(
                  'num mt-1 text-sm font-medium',
                  pending > 0 ? 'text-coral' : 'text-ink',
                )}
              >
                {inr(pending)}
              </p>
            </div>
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-ink-soft">
            Payment
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Method">
              <select
                className="field"
                value={form.paymentMethod}
                onChange={(event) =>
                  set('paymentMethod', event.target.value as PaymentMethod)
                }
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="BANK">Bank transfer</option>
                <option value="OTHER">Other</option>
              </select>
            </Field>
            <Field label="Payment status">
              <button
                type="button"
                onClick={() => set('paidInFull', !form.paidInFull)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition',
                  form.paidInFull
                    ? 'border-brand/30 bg-brand-soft text-brand-dark'
                    : 'border-line bg-white text-ink-soft',
                )}
              >
                <span
                  className={cn(
                    'grid h-5 w-5 place-items-center rounded-md border',
                    form.paidInFull
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-white',
                  )}
                >
                  {form.paidInFull && <Check size={13} />}
                </span>
                {form.paidInFull ? 'Paid in full' : 'Partially paid / pending'}
              </button>
            </Field>
          </div>

          {!form.paidInFull && (
            <div className="mt-3">
              <Field label="Amount received" hint={`Pending will be ${inr(pending)}`}>
                <input
                  type="number"
                  min="0"
                  max={gross}
                  className="field"
                  value={form.amountReceived}
                  onChange={(event) => set('amountReceived', event.target.value)}
                  placeholder="0"
                />
              </Field>
            </div>
          )}

          <Field label="Notes" className="mt-3">
            <textarea
              className="field min-h-20 resize-y"
              value={form.notes}
              onChange={(event) => set('notes', event.target.value)}
              placeholder="Airport pickup, waited 20 minutes…"
            />
          </Field>
        </section>

        {error && (
          <div className="rounded-xl border border-coral/20 bg-coral-soft px-3.5 py-3 text-xs font-medium leading-relaxed text-coral">
            {error}
          </div>
        )}
      </form>
    </Modal>
  )
}
