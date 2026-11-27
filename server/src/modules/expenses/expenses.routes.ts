import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { parse } from '../../utils/parse'
import * as expenseService from './expenses.service'
import type { ExpenseInput } from './expenses.service'

const router = Router()
router.use(requireAuth)

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
const category = z.enum([
  'FUEL',
  'MAINTENANCE',
  'REPAIR',
  'TOLL',
  'PARKING',
  'INSURANCE',
  'PERMIT',
  'EMI',
  'DRIVER_PAYMENT',
  'FOOD',
  'OTHER',
])

const expenseSchema = z.object({
  vehicleId: z.string().min(1).nullable().optional(),
  tripId: z.string().min(1).nullable().optional(),
  category,
  expenseDate: dateOnly,
  amount: z.coerce.number().min(0).max(10_000_000),
  litres: z.coerce.number().min(0).max(10_000).nullable().optional(),
  odometer: z.coerce.number().int().min(0).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  receiptUrl: z.string().trim().max(500).nullable().optional(),
})

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  vehicleId: z.string().min(1).optional(),
  tripId: z.string().min(1).optional(),
  category: category.optional(),
  search: z.string().trim().max(100).optional(),
})

router.get('/', async (req, res) => {
  const filters = parse(listQuery, req.query)
  res.json(await expenseService.listExpenses(currentUserId(req), filters as never))
})

router.get('/:id', async (req, res) => {
  res.json({ item: await expenseService.getExpense(currentUserId(req), req.params.id) })
})

router.post('/', async (req, res) => {
  const input = parse(expenseSchema, req.body) as unknown as ExpenseInput
  res.status(201).json({
    item: await expenseService.createExpense(currentUserId(req), input),
  })
})

router.put('/:id', async (req, res) => {
  const input = parse(expenseSchema, req.body) as unknown as ExpenseInput
  res.json({
    item: await expenseService.updateExpense(
      currentUserId(req),
      req.params.id,
      input,
    ),
  })
})

router.delete('/:id', async (req, res) => {
  await expenseService.deleteExpense(currentUserId(req), req.params.id)
  res.status(204).send()
})

export default router
