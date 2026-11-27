import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { parse } from '../../utils/parse'
import * as tripService from './trips.service'
import type { TripInput } from './trips.service'

const router = Router()
router.use(requireAuth)

const money = z.coerce.number().min(0).max(10_000_000)
const optionalMoney = money.default(0)
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

const tripSchema = z.object({
  vehicleId: z.string().min(1).nullable().optional(),
  mode: z.enum([
    'OWN_VEHICLE_SELF',
    'OWN_VEHICLE_HIRED_DRIVER',
    'OTHER_VEHICLE_SELF',
  ]),
  status: z.enum(['COMPLETED', 'CANCELLED']).default('COMPLETED'),
  tripDate: dateOnly,
  startedAt: z.string().nullable().optional(),
  endedAt: z.string().nullable().optional(),
  customerName: z.string().trim().max(80).nullable().optional(),
  customerPhone: z.string().trim().max(20).nullable().optional(),
  startLocation: z.string().trim().max(120).nullable().optional(),
  endLocation: z.string().trim().max(120).nullable().optional(),
  startOdometer: z.coerce.number().int().min(0).nullable().optional(),
  endOdometer: z.coerce.number().int().min(0).nullable().optional(),
  distanceKm: z.coerce.number().min(0).max(100_000).default(0),
  waitingMinutes: z.coerce.number().int().min(0).max(10_000).default(0),
  fareAmount: optionalMoney,
  tipAmount: optionalMoney,
  tollAmount: optionalMoney,
  parkingAmount: optionalMoney,
  otherCharges: optionalMoney,
  discount: optionalMoney,
  driverFee: optionalMoney,
  amountReceived: optionalMoney,
  paymentMethod: z
    .enum(['CASH', 'UPI', 'CARD', 'BANK', 'OTHER'])
    .default('CASH'),
  hiredDriverName: z.string().trim().max(80).nullable().optional(),
  externalVehicle: z.string().trim().max(120).nullable().optional(),
  vehicleOwner: z.string().trim().max(80).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
})

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  vehicleId: z.string().min(1).optional(),
  mode: z
    .enum([
      'OWN_VEHICLE_SELF',
      'OWN_VEHICLE_HIRED_DRIVER',
      'OTHER_VEHICLE_SELF',
    ])
    .optional(),
  status: z.enum(['COMPLETED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PAID', 'PARTIAL', 'PENDING']).optional(),
  search: z.string().trim().max(100).optional(),
})

router.get('/', async (req, res) => {
  const filters = parse(listQuery, req.query)
  res.json(await tripService.listTrips(currentUserId(req), filters as never))
})

router.get('/:id', async (req, res) => {
  res.json({ item: await tripService.getTrip(currentUserId(req), req.params.id) })
})

router.post('/', async (req, res) => {
  const input = parse(tripSchema, req.body) as unknown as TripInput
  res.status(201).json({
    item: await tripService.createTrip(currentUserId(req), input),
  })
})

router.put('/:id', async (req, res) => {
  const input = parse(tripSchema, req.body) as unknown as TripInput
  res.json({
    item: await tripService.updateTrip(
      currentUserId(req),
      req.params.id,
      input,
    ),
  })
})

router.delete('/:id', async (req, res) => {
  await tripService.deleteTrip(currentUserId(req), req.params.id)
  res.status(204).send()
})

export default router
