import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { parse } from '../../utils/parse'
import * as profileService from './profile.service'

const router = Router()
router.use(requireAuth)

const updateSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  licenseNumber: z.string().trim().max(40).nullable().optional(),
  licenseExpiry: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .nullable()
    .optional(),
})

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(72),
})

router.get('/', async (req, res) => {
  res.json({ user: await profileService.getProfile(currentUserId(req)) })
})

router.patch('/', async (req, res) => {
  const input = parse(updateSchema, req.body)
  res.json({ user: await profileService.updateProfile(currentUserId(req), input) })
})

router.post('/password', async (req, res) => {
  const input = parse(passwordSchema, req.body)
  await profileService.changePassword(
    currentUserId(req),
    input.currentPassword,
    input.newPassword,
  )
  res.json({ message: 'Password updated' })
})

export default router
