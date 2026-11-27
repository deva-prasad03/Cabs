import {
  BadgeCheck,
  CreditCard,
  ExternalLink,
  FileText,
  Leaf,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../contexts/ToastContext'
import { api, errorMessage } from '../lib/api'
import {
  cn,
  DOCUMENT_LABELS,
  expiryLabel,
  formatDate,
} from '../lib/format'
import type {
  DocumentRecord,
  DocumentType,
  Vehicle,
} from '../types'
import { ConfirmDialog } from '../components/Modal'
import { DocumentForm } from '../components/DocumentForm'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Spinner,
} from '../components/ui'

const icons = {
  RC: FileText,
  INSURANCE: ShieldCheck,
  LICENSE: CreditCard,
  PERMIT: BadgeCheck,
  POLLUTION: Leaf,
  OTHER: FileText,
}

export default function DocumentsPage() {
  const { push } = useToast()
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DocumentRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [documentResponse, vehicleResponse] = await Promise.all([
        api<{ items: DocumentRecord[] }>('/documents'),
        api<{ items: Vehicle[] }>('/vehicles'),
      ])
      setDocuments(documentResponse.items)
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
      await api(`/documents/${deleteTarget.id}`, { method: 'DELETE' })
      push({ title: 'Document deleted' })
      setDeleteTarget(null)
      await load()
    } catch (caught) {
      push({
        title: 'Could not delete document',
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

  const filtered = typeFilter
    ? documents.filter((document) => document.type === typeFilter)
    : documents

  const expiring = documents.filter((document) => {
    const expiry = expiryLabel(document.expiresAt)
    return expiry.tone === 'warning'
  }).length
  const expired = documents.filter(
    (document) => expiryLabel(document.expiresAt).tone === 'danger',
  ).length

  return (
    <div>
      <PageHeader
        eyebrow="Garage"
        title="Documents"
        description="RC, insurance, permits and licence — with expiry reminders."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            Add document
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Documents', value: documents.length, hint: 'On file' },
          { label: 'Expiring soon', value: expiring, hint: 'Within 30 days' },
          { label: 'Expired', value: expired, hint: 'Needs renewal' },
        ].map((item) => (
          <div key={item.label} className="card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink-faint">
              {item.label}
            </p>
            <p
              className={cn(
                'num mt-2 text-xl font-medium tracking-[-0.03em]',
                item.label === 'Expired' && item.value > 0 && 'text-coral',
                item.label === 'Expiring soon' && item.value > 0 && 'text-[#a06c1d]',
              )}
            >
              {item.value}
            </p>
            <p className="mt-1 text-[10px] text-ink-faint">{item.hint}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTypeFilter('')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[11px] font-semibold transition',
            typeFilter === ''
              ? 'bg-ink text-white'
              : 'border border-line bg-white text-ink-soft hover:text-ink',
          )}
        >
          All documents
        </button>
        {(Object.entries(DOCUMENT_LABELS) as [DocumentType, string][]).map(
          ([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTypeFilter(value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[11px] font-semibold transition',
                typeFilter === value
                  ? 'bg-ink text-white'
                  : 'border border-line bg-white text-ink-soft hover:text-ink',
              )}
            >
              {label}
            </button>
          ),
        )}
      </div>

      {loading ? (
        <div className="card">
          <Spinner />
        </div>
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-semibold">Could not load documents</p>
          <p className="mt-1 text-xs text-ink-soft">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={FileText}
            title={
              typeFilter ? 'No documents of this type' : 'No documents saved'
            }
            description="Add RC, insurance and permits so expiry reminders show up on the dashboard."
            action={
              typeFilter ? (
                <Button variant="secondary" onClick={() => setTypeFilter('')}>
                  Show all documents
                </Button>
              ) : (
                <Button
                  icon={Plus}
                  onClick={() => {
                    setEditing(null)
                    setFormOpen(true)
                  }}
                >
                  Add document
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((document) => {
            const Icon = icons[document.type]
            const expiry = expiryLabel(document.expiresAt)
            const tone =
              expiry.tone === 'danger'
                ? 'coral'
                : expiry.tone === 'warning'
                  ? 'amber'
                  : 'brand'
            return (
              <article key={document.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-paper text-ink-soft">
                      <Icon size={18} />
                    </span>
                    <div>
                      <h2 className="text-xs font-bold text-ink">
                        {DOCUMENT_LABELS[document.type]}
                      </h2>
                      <p className="mt-0.5 text-[10px] text-ink-faint">
                        {document.vehicle
                          ? `${document.vehicle.name} · ${document.vehicle.registrationNo}`
                          : 'Personal'}
                      </p>
                    </div>
                  </div>
                  <Badge tone={tone} dot>
                    {expiry.label}
                  </Badge>
                </div>

                <div className="mt-4 space-y-2 border-t border-line-soft pt-3 text-[11px]">
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Number</span>
                    <span className="truncate font-mono text-[10px] text-ink">
                      {document.number || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Issued</span>
                    <span className="text-ink">{formatDate(document.issuedAt)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-ink-faint">Expires</span>
                    <span
                      className={cn(
                        'font-medium',
                        expiry.tone === 'danger' && 'text-coral',
                        expiry.tone === 'warning' && 'text-[#a06c1d]',
                      )}
                    >
                      {formatDate(document.expiresAt)}
                    </span>
                  </div>
                </div>

                {document.notes && (
                  <p className="mt-3 line-clamp-2 text-[10px] leading-relaxed text-ink-faint">
                    {document.notes}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-line-soft pt-3">
                  {document.fileUrl ? (
                    <a
                      href={document.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-brand hover:underline"
                    >
                      Open file <ExternalLink size={11} />
                    </a>
                  ) : (
                    <span className="text-[10px] text-ink-faint">No file attached</span>
                  )}
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setEditing(document)
                        setFormOpen(true)
                      }}
                      aria-label="Edit document"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn hover:text-coral"
                      onClick={() => setDeleteTarget(document)}
                      aria-label="Delete document"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <DocumentForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        vehicles={vehicleOptions}
        document={editing}
        onSaved={load}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete this document?"
        description={
          deleteTarget
            ? `${DOCUMENT_LABELS[deleteTarget.type]}${deleteTarget.number ? ` (${deleteTarget.number})` : ''} will be removed. Any uploaded file stays on disk but is no longer linked.`
            : ''
        }
      />
    </div>
  )
}
