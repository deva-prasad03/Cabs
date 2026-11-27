import type {
  DocumentType,
  ExpenseCategory,
  FuelType,
  MaintenanceType,
  Ownership,
  PaymentMethod,
  PaymentStatus,
  TripMode,
  VehicleStatus,
} from '../types'

export function cn(...values: (string | false | null | undefined)[]) {
  return values.filter(Boolean).join(' ')
}

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const currencyPrecise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function inr(value: number | null | undefined) {
  return currency.format(Number(value ?? 0))
}

export function inrPrecise(value: number | null | undefined) {
  return currencyPrecise.format(Number(value ?? 0))
}

export function compactInr(value: number | null | undefined) {
  const amount = Number(value ?? 0)
  const abs = Math.abs(amount)
  if (abs >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)} Cr`
  if (abs >= 100_000) return `₹${(amount / 100_000).toFixed(2)} L`
  if (abs >= 1_000) return `₹${(amount / 1_000).toFixed(1)}k`
  return `₹${Math.round(amount)}`
}

export function formatKm(value: number | null | undefined) {
  const amount = Number(value ?? 0)
  return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(amount)} km`
}

export function formatNumber(value: number | null | undefined) {
  return new Intl.NumberFormat('en-IN').format(Number(value ?? 0))
}

export function toISODate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayISO() {
  return toISODate(new Date())
}

export function addDaysISO(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

export function monthStartISO() {
  const date = new Date()
  return toISODate(new Date(date.getFullYear(), date.getMonth(), 1))
}

export function lastMonthRange() {
  const now = new Date()
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const last = new Date(now.getFullYear(), now.getMonth(), 0)
  return { from: toISODate(first), to: toISODate(last) }
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateShort(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  })
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatTime(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function monthLabel(value: string) {
  const [year, month] = value.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  })
}

export function daysUntil(value: string | null | undefined) {
  if (!value) return null
  const target = new Date(value)
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const end = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  return Math.round((end.getTime() - start.getTime()) / 86_400_000)
}

export function expiryLabel(value: string | null | undefined) {
  const days = daysUntil(value)
  if (days === null) return { label: 'No expiry', tone: 'neutral' as const }
  if (days < 0) return { label: `Expired ${Math.abs(days)}d ago`, tone: 'danger' as const }
  if (days === 0) return { label: 'Expires today', tone: 'danger' as const }
  if (days <= 30) return { label: `${days}d left`, tone: 'warning' as const }
  return { label: formatDate(value), tone: 'neutral' as const }
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export const MODE_LABELS: Record<TripMode, string> = {
  OWN_VEHICLE_SELF: 'Own car · self driven',
  OWN_VEHICLE_HIRED_DRIVER: 'Own car · hired driver',
  OTHER_VEHICLE_SELF: 'Acting driver · other car',
}

export const MODE_SHORT: Record<TripMode, string> = {
  OWN_VEHICLE_SELF: 'Self driven',
  OWN_VEHICLE_HIRED_DRIVER: 'Hired driver',
  OTHER_VEHICLE_SELF: 'Acting driver',
}

export const MODE_DESCRIPTIONS: Record<TripMode, string> = {
  OWN_VEHICLE_SELF: 'You drove your own vehicle.',
  OWN_VEHICLE_HIRED_DRIVER: 'Your vehicle went out with another driver.',
  OTHER_VEHICLE_SELF: 'You drove someone else’s vehicle.',
}

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  FUEL: 'Fuel',
  MAINTENANCE: 'Maintenance',
  REPAIR: 'Repair',
  TOLL: 'Toll',
  PARKING: 'Parking',
  INSURANCE: 'Insurance',
  PERMIT: 'Permit',
  EMI: 'EMI',
  DRIVER_PAYMENT: 'Driver payment',
  FOOD: 'Food',
  OTHER: 'Other',
}

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  RC: 'Registration certificate',
  INSURANCE: 'Insurance',
  LICENSE: 'Driving licence',
  PERMIT: 'Permit',
  POLLUTION: 'Pollution certificate',
  OTHER: 'Other document',
}

export const MAINTENANCE_LABELS: Record<MaintenanceType, string> = {
  SERVICE: 'Service',
  REPAIR: 'Repair',
  TYRE: 'Tyre',
  INSURANCE: 'Insurance',
  OTHER: 'Other',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PAID: 'Paid',
  PARTIAL: 'Partial',
  PENDING: 'Pending',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Card',
  BANK: 'Bank transfer',
  OTHER: 'Other',
}

export const FUEL_LABELS: Record<FuelType, string> = {
  PETROL: 'Petrol',
  DIESEL: 'Diesel',
  CNG: 'CNG',
  EV: 'Electric',
  HYBRID: 'Hybrid',
}

export const OWNERSHIP_LABELS: Record<Ownership, string> = {
  OWNED: 'Owned',
  FINANCED: 'Financed',
  LEASED: 'Leased',
}

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  MAINTENANCE: 'In service',
}

export function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function percent(value: number | null | undefined) {
  if (value === null || value === undefined) return '—'
  const rounded = Math.round(value * 10) / 10
  return `${rounded > 0 ? '+' : ''}${rounded}%`
}
