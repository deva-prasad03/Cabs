import { useEffect, useState, type FormEvent } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import { DOCUMENT_LABELS } from '../lib/format'
import type {
  DocumentRecord,
  DocumentType,
  VehicleOption,
} from '../types'
import { FileUpload } from './FileUpload'
import { Modal } from './Modal'
import { Button, Field } from './ui'

type FormState = {
  type: DocumentType
  vehicleId: string
  number: string
  issuedAt: string
  expiresAt: string
  fileUrl: string
  notes: string
}

function buildInitial(document: DocumentRecord | null): FormState {
  return {
    type: document?.type ?? 'INSURANCE',
    vehicleId: document?.vehicleId ?? '',
    number: document?.number ?? '',
    issuedAt: document?.issuedAt?.slice(0, 10) ?? '',
    expiresAt: document?.expiresAt?.slice(0, 10) ?? '',
    fileUrl: document?.fileUrl ?? '',
    notes: document?.notes ?? '',
  }
}

export function DocumentForm({
  open,
  onClose,
  vehicles,
  document,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  vehicles: VehicleOption[]
  document: DocumentRecord | null
  onSaved: () => void
}) {
  const { push } = useToast()
  const [form, setForm] = useState<FormState>(() => buildInitial(document))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setForm(buildInitial(document))
      setError('')
    }
  }, [open, document])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    const body = {
      type: form.type,
      vehicleId: form.vehicleId || null,
      number: form.number.trim() || null,
      issuedAt: form.issuedAt || null,
      expiresAt: form.expiresAt || null,
      fileUrl: form.fileUrl || null,
      notes: form.notes.trim() || null,
    }

    setSaving(true)
    try {
      if (document) {
        await api(`/documents/${document.id}`, { method: 'PUT', body })
        push({ title: 'Document updated' })
      } else {
        await api('/documents', { method: 'POST', body })
        push({ title: 'Document saved' })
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
      title={document ? 'Edit document' : 'Add a document'}
      description="Keep RC, insurance, permits and licence expiries in one place."
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="document-form" loading={saving}>
            {document ? 'Save changes' : 'Save document'}
          </Button>
        </div>
      }
    >
      <form id="document-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Document type" required>
            <select
              className="field"
              value={form.type}
              onChange={(event) =>
                set('type', event.target.value as DocumentType)
              }
            >
              {Object.entries(DOCUMENT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Vehicle" hint="Leave blank for your personal licence.">
            <select
              className="field"
              value={form.vehicleId}
              onChange={(event) => set('vehicleId', event.target.value)}
            >
              <option value="">Personal / no vehicle</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.name} · {vehicle.registrationNo}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Document number">
            <input
              className="field"
              value={form.number}
              onChange={(event) => set('number', event.target.value)}
              placeholder="ICICI-4412-8891"
            />
          </Field>
          <Field label="Issued on">
            <input
              type="date"
              className="field"
              value={form.issuedAt}
              onChange={(event) => set('issuedAt', event.target.value)}
            />
          </Field>
          <Field label="Expires on" hint="Used for reminders.">
            <input
              type="date"
              className="field"
              value={form.expiresAt}
              onChange={(event) => set('expiresAt', event.target.value)}
            />
          </Field>
        </div>

        <FileUpload
          value={form.fileUrl}
          onChange={(url) => set('fileUrl', url)}
          label="Scanned copy"
        />

        <Field label="Notes">
          <textarea
            className="field min-h-20 resize-y"
            value={form.notes}
            onChange={(event) => set('notes', event.target.value)}
            placeholder="Comprehensive cover with zero depreciation."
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
