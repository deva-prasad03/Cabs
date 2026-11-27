import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { parse } from '../../utils/parse'
import * as maintenanceService from './maintenance.service'
import type { MaintenanceInput } from './maintenance.service'

const router = Router()
router.use(requireAuth)

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

const maintenanceSchema = z.object({
  vehicleId: z.string().min(1, 'Select a vehicle'),
  type: z.enum(['SERVICE', 'REPAIR', 'TYRE', 'INSURANCE', 'OTHER']),
  description: z.string().trim().min(2, 'Description is required').max(200),
  cost: z.coerce.number().min(0).max(10_000_000).default(0),
  odometer: z.coerce.number().int().min(0).nullable().optional(),
  performedAt: dateOnly,
  nextDueDate: dateOnly.nullable().optional(),
  nextDueOdometer: z.coerce.number().int().min(0).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
})

router.get('/', async (req, res) => {
  res.json({ items: await maintenanceService.listMaintenance(currentUserId(req)) })
})

router.get('/:id', async (req, res) => {
  res.json({
    item: await maintenanceService.getMaintenance(currentUserId(req), req.params.id),
  })
})

router.post('/', async (req, res) => {
  const input = parse(maintenanceSchema, req.body) as unknown as MaintenanceInput
  res.status(201).json({
    item: await maintenanceService.createMaintenance(currentUserId(req), input),
  })
})

router.put('/:id', async (req, res) => {
  const input = parse(maintenanceSchema, req.body) as unknown as MaintenanceInput
  res.json({
    item: await maintenanceService.updateMaintenance(
      currentUserId(req),
      req.params.id,
      input,
    ),
  })
})

router.delete('/:id', async (req, res) => {
  await maintenanceService.deleteMaintenance(currentUserId(req), req.params.id)
  res.status(204).send()
})

export default router
