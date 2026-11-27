import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { ApiError } from '../../middleware/error'
import { addDays, formatDateOnly, resolveRange, startOfToday } from '../../utils/dates'
import { sendCsv } from '../../utils/csv'
import { parse } from '../../utils/parse'
import {
  getExpenseExport,
  getMaintenanceExport,
  getReport,
  getTripExport,
} from './reports.service'

const router = Router()
router.use(requireAuth)

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const querySchema = z.object({
  from: dateOnly.optional(),
  to: dateOnly.optional(),
})

function rangeFromQuery(query: unknown) {
  const parsed = parse(querySchema, query)
  const { from, to } = resolveRange(
    parsed.from,
    parsed.to,
    addDays(startOfToday(), -179),
  )
  if (from > to) throw new ApiError(400, 'The start date must be before the end date')
  return { from, to }
}

router.get('/', async (req, res) => {
  const { from, to } = rangeFromQuery(req.query)
  res.json(await getReport(currentUserId(req), from, to))
})

router.get('/export/trips', async (req, res) => {
  const { from, to } = rangeFromQuery(req.query)
  const rows = await getTripExport(currentUserId(req), from, to)
  sendCsv(res, `trips-${formatDateOnly(from)}-to-${formatDateOnly(to)}.csv`, rows, [
    { key: 'date', label: 'Date' },
    { key: 'mode', label: 'Mode' },
    { key: 'status', label: 'Status' },
    { key: 'vehicle', label: 'Vehicle' },
    { key: 'owner', label: 'Vehicle owner' },
    { key: 'driver', label: 'Hired driver' },
    { key: 'customer', label: 'Customer' },
    { key: 'route', label: 'Route' },
    { key: 'distanceKm', label: 'Distance (km)' },
    { key: 'fare', label: 'Fare' },
    { key: 'tip', label: 'Tip' },
    { key: 'toll', label: 'Toll' },
    { key: 'parking', label: 'Parking' },
    { key: 'other', label: 'Other charges' },
    { key: 'discount', label: 'Discount' },
    { key: 'driverFee', label: 'Driver fee' },
    { key: 'gross', label: 'Gross amount' },
    { key: 'received', label: 'Received' },
    { key: 'pending', label: 'Pending' },
    { key: 'paymentStatus', label: 'Payment status' },
    { key: 'paymentMethod', label: 'Payment method' },
  ])
})

router.get('/export/expenses', async (req, res) => {
  const { from, to } = rangeFromQuery(req.query)
  const rows = await getExpenseExport(currentUserId(req), from, to)
  sendCsv(res, `expenses-${formatDateOnly(from)}-to-${formatDateOnly(to)}.csv`, rows, [
    { key: 'date', label: 'Date' },
    { key: 'category', label: 'Category' },
    { key: 'vehicle', label: 'Vehicle' },
    { key: 'trip', label: 'Trip customer' },
    { key: 'amount', label: 'Amount' },
    { key: 'litres', label: 'Litres' },
    { key: 'odometer', label: 'Odometer' },
    { key: 'notes', label: 'Notes' },
  ])
})

router.get('/export/maintenance', async (req, res) => {
  const { from, to } = rangeFromQuery(req.query)
  const rows = await getMaintenanceExport(currentUserId(req), from, to)
  sendCsv(
    res,
    `maintenance-${formatDateOnly(from)}-to-${formatDateOnly(to)}.csv`,
    rows,
    [
      { key: 'date', label: 'Date' },
      { key: 'vehicle', label: 'Vehicle' },
      { key: 'type', label: 'Type' },
      { key: 'description', label: 'Description' },
      { key: 'cost', label: 'Cost' },
      { key: 'odometer', label: 'Odometer' },
      { key: 'nextDueDate', label: 'Next due date' },
      { key: 'nextDueOdometer', label: 'Next due odometer' },
      { key: 'notes', label: 'Notes' },
    ],
  )
})

router.get('/export/summary', async (req, res) => {
  const { from, to } = rangeFromQuery(req.query)
  const report = await getReport(currentUserId(req), from, to)
  const rows = [
    { metric: 'Period', value: `${report.range.from} to ${report.range.to}` },
    { metric: 'Completed trips', value: report.totals.trips },
    { metric: 'Cancelled trips', value: report.totals.cancelledTrips },
    { metric: 'Distance (km)', value: report.totals.distanceKm },
    { metric: 'Gross earnings', value: report.totals.grossEarnings },
    { metric: 'Driver fees', value: report.totals.driverFees },
    { metric: 'Net earnings', value: report.totals.netEarnings },
    { metric: 'Expenses', value: report.totals.expenses },
    { metric: 'Net profit', value: report.totals.netProfit },
    { metric: 'Pending payments', value: report.totals.pendingPayments },
    { metric: 'Average trip value', value: report.totals.avgTripValue },
    { metric: 'Average rate per km', value: report.totals.avgRatePerKm },
    ...report.byMode.map((row) => ({
      metric: `Net earnings · ${row.mode}`,
      value: row.netEarnings,
    })),
    ...report.byCategory.map((row) => ({
      metric: `Expense · ${row.category}`,
      value: row.amount,
    })),
  ]
  sendCsv(
    res,
    `summary-${formatDateOnly(from)}-to-${formatDateOnly(to)}.csv`,
    rows,
    [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Value' },
    ],
  )
})

export default router
