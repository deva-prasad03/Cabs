import { useEffect, useState, type FormEvent } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import {
  CATEGORY_LABELS,
  inr,
  todayISO,
} from '../lib/format'
import type {
  Expense,
  ExpenseCategory,
  VehicleOption,
} from '../types'
import { FileUpload } from './FileUpload'
import { Modal } from './Modal'
import { Button, Field } from './ui'

const categories = Object.entries(CATEGORY_LABELS) as [ExpenseCategory, string][]

type FormState = {
  category: ExpenseCategory
  expenseDate: string
  vehicleId: string
  amount: string
  litres: string
  odometer: string
  notes: string
  receiptUrl: string
}

function text(value: number | null | undefined) {
  return value === null || value === undefined || value === 0 ? '' : String(value)
}

function numberValue(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

function buildInitial(expense: Expense | null): FormState {
  return {
    category: expense?.category ?? 'FUEL',
    expenseDate: expense?.expenseDate?.slice(0, 10) ?? todayISO(),
    vehicleId: expense?.vehicleId ?? '',
    amount: text(expense?.amount),
    litres: text(expense?.litres),
    odometer: text(expense?.odometer),
    notes: expense?.notes ?? '',
    receiptUrl: expense?.receiptUrl ?? '',
  }
}

export function ExpenseForm({
  open,
  onClose,
  vehicles,
  expense,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  vehicles: VehicleOption[]
  expense: Expense | null
  onSaved: () => void
}) {
  const { push } = useToast()
  const [form, setForm] = useState<FormState>(() => buildInitial(expense))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setForm(buildInitial(expense))
      setError('')
    }
  }, [open, expense])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const litres = numberValue(form.litres)
  const amount = numberValue(form.amount)
  const ratePerLitre = litres > 0 ? amount / litres : 0

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!form.expenseDate) {
      setError('Choose the expense date.')
      return
    }
    if (amount <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }

    const body = {
      category: form.category,
      expenseDate: form.expenseDate,
      vehicleId: form.vehicleId || null,
      amount,
      litres: form.category === 'FUEL' && form.litres ? litres : null,
      odometer: form.odometer ? Number.parseInt(form.odometer, 10) : null,
      notes: form.notes.trim() || null,
      receiptUrl: form.receiptUrl || null,
    }

    setSaving(true)
    try {
      if (expense) {
        await api(`/expenses/${expense.id}`, { method: 'PUT', body })
        push({ title: 'Expense updated' })
      } else {
        await api('/expenses', { method: 'POST', body })
        push({ title: 'Expense logged', description: `${inr(amount)} added to your costs.` })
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
      title={expense ? 'Edit expense' : 'Add an expense'}
      description="Every cost you track makes the profit number more honest."
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" loading={saving}>
            {expense ? 'Save changes' : 'Save expense'}
          </Button>
        </div>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category" required>
            <select
              className="field"
              value={form.category}
              onChange={(event) =>
                set('category', event.target.value as ExpenseCategory)
              }
            >
              {categories.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date" required>
            <input
              type="date"
              className="field"
              value={form.expenseDate}
              max={todayISO()}
              onChange={(event) => set('expenseDate', event.target.value)}
            />
          </Field>
          <Field label="Vehicle" hint="Leave blank for personal or general costs.">
            <select
              className="field"
              value={form.vehicleId}
              onChange={(event) => set('vehicleId', event.target.value)}
            >
              <option value="">No vehicle</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.name} · {vehicle.registrationNo}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Amount (₹)" required>
            <input
              type="number"
              min="0"
              step="0.01"
              className="field"
              value={form.amount}
              onChange={(event) => set('amount', event.target.value)}
              placeholder="2500"
            />
          </Field>
        </div>

        {form.category === 'FUEL' && (
          <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-3">
            <Field label="Litres">
              <input
                type="number"
                min="0"
                step="0.01"
                className="field"
                value={form.litres}
                onChange={(event) => set('litres', event.target.value)}
                placeholder="28.5"
              />
            </Field>
            <Field label="Odometer">
              <input
                type="number"
                min="0"
                className="field"
                value={form.odometer}
                onChange={(event) => set('odometer', event.target.value)}
                placeholder="68420"
              />
            </Field>
            <div className="flex flex-col justify-end pb-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-ink-faint">
                Rate per litre
              </p>
              <p className="num mt-1 text-sm font-medium text-ink">
                {ratePerLitre > 0 ? `₹${ratePerLitre.toFixed(2)}` : '—'}
              </p>
            </div>
          </div>
        )}

        {form.category === 'MAINTENANCE' || form.category === 'REPAIR' ? (
          <div className="rounded-xl border border-amber/25 bg-amber-soft px-3.5 py-3 text-[11px] leading-relaxed text-[#7f5a1a]">
            Tip: logging a service from the Maintenance page also records its cost
            here automatically, with the vehicle and odometer attached.
          </div>
        ) : null}

        <FileUpload
          value={form.receiptUrl}
          onChange={(url) => set('receiptUrl', url)}
          label="Receipt"
        />

        <Field label="Notes">
          <textarea
            className="field min-h-20 resize-y"
            value={form.notes}
            onChange={(event) => set('notes', event.target.value)}
            placeholder="HP pump, Guindy · full tank"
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
