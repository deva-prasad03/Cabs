import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { parse } from '../../utils/parse'
import * as vehicleService from './vehicles.service'

const router = Router()
router.use(requireAuth)

const fuelType = z.enum(['PETROL', 'DIESEL', 'CNG', 'EV', 'HYBRID'])
const ownership = z.enum(['OWNED', 'FINANCED', 'LEASED'])
const status = z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE'])

const vehicleSchema = z.object({
  name: z.string().trim().min(1, 'Vehicle name is required').max(60),
  make: z.string().trim().min(1, 'Make is required').max(40),
  model: z.string().trim().min(1, 'Model is required').max(40),
  year: z.coerce.number().int().min(1980).max(2100),
  registrationNo: z.string().trim().min(4, 'Registration number is required').max(20),
  fuelType: fuelType.default('PETROL'),
  ownership: ownership.default('OWNED'),
  currentOdometer: z.coerce.number().int().min(0).default(0),
  ratePerKm: z.coerce.number().min(0).max(10000).default(0),
  baseFare: z.coerce.number().min(0).max(100000).default(0),
  status: status.default('ACTIVE'),
  notes: z.string().trim().max(500).nullable().optional(),
})

const updateSchema = vehicleSchema.partial()

router.get('/', async (req, res) => {
  res.json({ items: await vehicleService.listVehicles(currentUserId(req)) })
})

router.get('/:id', async (req, res) => {
  res.json({ item: await vehicleService.getVehicle(currentUserId(req), req.params.id) })
})

router.post('/', async (req, res) => {
  const input = parse(vehicleSchema, req.body)
  res.status(201).json({
    item: await vehicleService.createVehicle(currentUserId(req), input),
  })
})

router.patch('/:id', async (req, res) => {
  const input = parse(updateSchema, req.body)
  res.json({
    item: await vehicleService.updateVehicle(
      currentUserId(req),
      req.params.id,
      input,
    ),
  })
})

router.delete('/:id', async (req, res) => {
  await vehicleService.deleteVehicle(currentUserId(req), req.params.id)
  res.status(204).send()
})

export default router
