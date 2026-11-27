import {
  Fuel,
  Pencil,
  Plus,
  ReceiptText,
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
  CATEGORY_LABELS,
  cn,
  formatDate,
  inr,
} from '../lib/format'
import type {
  Expense,
  ExpenseCategory,
  ExpenseListResponse,
  Vehicle,
  VehicleOption,
} from '../types'
import { ExpenseForm } from '../components/ExpenseForm'
import { ConfirmDialog } from '../components/Modal'
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Pagination,
  Spinner,
} from '../components/ui'

const PAGE_SIZE = 25

function categoryTone(category: ExpenseCategory) {
  if (category === 'FUEL') return 'amber' as const
  if (category === 'MAINTENANCE' || category === 'REPAIR') return 'coral' as const
  if (category === 'EMI' || category === 'INSURANCE') return 'slate' as const
  return 'neutral' as const
}

export default function ExpensesPage() {
  const { push } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [vehicles, setVehicles] = useState<VehicleOption[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [total, setTotal] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const search = useDebouncedValue(searchInput, 300)
  const [category, setCategory] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadExpenses = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })
      if (search) params.set('search', search)
      if (category) params.set('category', category)
      if (vehicleId) params.set('vehicleId', vehicleId)
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      const response = await api<ExpenseListResponse>(
        `/expenses?${params.toString()}`,
      )
      setExpenses(response.items)
      setTotal(response.total)
      setTotalAmount(response.totalAmount)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [page, search, category, vehicleId, from, to])

  useEffect(() => {
    void loadExpenses()
  }, [loadExpenses])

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
  }, [search, category, vehicleId, from, to])

  useEffect(() => {
    if (!searchParams.get('new')) return
    setEditing(null)
    setFormOpen(true)
    const next = new URLSearchParams(searchParams)
    next.delete('new')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  const hasFilters = Boolean(search || category || vehicleId || from || to)

  function clearFilters() {
    setSearchInput('')
    setCategory('')
    setVehicleId('')
    setFrom('')
    setTo('')
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api(`/expenses/${deleteTarget.id}`, { method: 'DELETE' })
      push({ title: 'Expense deleted' })
      setDeleteTarget(null)
      await loadExpenses()
    } catch (caught) {
      push({ title: 'Could not delete expense', description: errorMessage(caught), tone: 'error' })
    } finally {
      setDeleting(false)
    }
  }

  const average = total > 0 ? totalAmount / total : 0

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Expenses"
        description="Fuel, tolls, parking, EMI and every other cost of earning."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            Add expense
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink-faint">
            Total for filters
          </p>
          <p className="num mt-2 text-xl font-medium tracking-[-0.03em]">
            {inr(totalAmount)}
          </p>
          <p className="mt-1 text-[10px] text-ink-faint">
            {total} {total === 1 ? 'entry' : 'entries'}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink-faint">
            Average entry
          </p>
          <p className="num mt-2 text-xl font-medium tracking-[-0.03em]">
            {inr(average)}
          </p>
          <p className="mt-1 text-[10px] text-ink-faint">Across the current filter</p>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-soft text-[#a06c1d]">
            <Fuel size={18} />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink-faint">
              Fuel tracking
            </p>
            <p className="mt-1 text-[11px] text-ink-soft">
              Add litres and odometer on fuel entries for rate-per-litre.
            </p>
          </div>
        </div>
      </div>

      <div className="card mb-4 p-4">
        <div className="grid gap-2 lg:grid-cols-[1.4fr_repeat(2,1fr)]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              className="field pl-9"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search notes or vehicle…"
            />
          </div>
          <select
            className="field"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>
            {(Object.entries(CATEGORY_LABELS) as [ExpenseCategory, string][]).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ),
            )}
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
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold">Could not load expenses</p>
            <p className="mt-1 text-xs text-ink-soft">{error}</p>
            <Button variant="secondary" className="mt-4" onClick={loadExpenses}>
              Try again
            </Button>
          </div>
        ) : expenses.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={hasFilters ? 'No expenses match these filters' : 'No expenses yet'}
            description={
              hasFilters
                ? 'Try a wider date range or clear the filters.'
                : 'Fuel and service costs are what turn earnings into profit.'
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
                  Add expense
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px]">
                <thead className="border-b border-line bg-paper/50">
                  <tr>
                    <th className="table-head">Date</th>
                    <th className="table-head">Category</th>
                    <th className="table-head">Vehicle</th>
                    <th className="table-head">Notes</th>
                    <th className="table-head text-right">Amount</th>
                    <th className="table-head text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {expenses.map((expense) => (
                    <tr key={expense.id} className="transition hover:bg-paper/40">
                      <td className="table-cell text-xs">
                        {formatDate(expense.expenseDate)}
                      </td>
                      <td className="table-cell">
                        <Badge tone={categoryTone(expense.category)}>
                          {CATEGORY_LABELS[expense.category]}
                        </Badge>
                      </td>
                      <td className="table-cell text-xs text-ink-soft">
                        {expense.vehicle?.name ?? '—'}
                      </td>
                      <td className="table-cell">
                        <p className="max-w-[260px] truncate text-xs text-ink-soft">
                          {expense.notes || '—'}
                        </p>
                        {expense.category === 'FUEL' && expense.litres && (
                          <p className="mt-0.5 text-[10px] text-ink-faint">
                            {expense.litres} L
                            {expense.amount > 0 && expense.litres > 0
                              ? ` · ₹${(expense.amount / expense.litres).toFixed(2)}/L`
                              : ''}
                          </p>
                        )}
                      </td>
                      <td className="table-cell num text-right text-xs font-semibold">
                        {inr(expense.amount)}
                      </td>
                      <td className="table-cell text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => {
                              setEditing(expense)
                              setFormOpen(true)
                            }}
                            aria-label="Edit expense"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn hover:text-coral"
                            onClick={() => setDeleteTarget(expense)}
                            aria-label="Delete expense"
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
              {expenses.map((expense) => (
                <div key={expense.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge tone={categoryTone(expense.category)}>
                        {CATEGORY_LABELS[expense.category]}
                      </Badge>
                      <p className="mt-2 text-[11px] text-ink-soft">
                        {formatDate(expense.expenseDate)}
                        {expense.vehicle ? ` · ${expense.vehicle.name}` : ''}
                      </p>
                      {expense.notes && (
                        <p className="mt-1 text-[11px] text-ink-faint">
                          {expense.notes}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="num text-sm font-semibold">{inr(expense.amount)}</p>
                      {expense.category === 'FUEL' && expense.litres && (
                        <p className="mt-0.5 text-[10px] text-ink-faint">
                          {expense.litres} L
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end gap-1 border-t border-line-soft pt-2">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => {
                        setEditing(expense)
                        setFormOpen(true)
                      }}
                      aria-label="Edit expense"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn hover:text-coral"
                      onClick={() => setDeleteTarget(expense)}
                      aria-label="Delete expense"
                    >
                      <Trash2 size={15} />
                    </button>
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

      <ExpenseForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        vehicles={vehicles}
        expense={editing}
        onSaved={loadExpenses}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete this expense?"
        description={
          deleteTarget
            ? `${CATEGORY_LABELS[deleteTarget.category]} of ${inr(deleteTarget.amount)} on ${formatDate(deleteTarget.expenseDate)} will be removed from the ledger.`
            : ''
        }
      />
    </div>
  )
}
