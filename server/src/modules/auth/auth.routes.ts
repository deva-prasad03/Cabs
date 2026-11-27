import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { parse } from '../../utils/parse'
import * as authService from './auth.service'

const router = Router()

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')

const setupSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  email,
  phone: z.string().trim().max(20).optional(),
  password,
})

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
})

router.get('/status', async (_req, res) => {
  res.json({ needsSetup: await authService.needsSetup() })
})

router.post('/setup', async (req, res) => {
  const input = parse(setupSchema, req.body)
  const result = await authService.setup(input)
  res.status(201).json(result)
})

router.post('/login', async (req, res) => {
  const input = parse(loginSchema, req.body)
  const result = await authService.login(input)
  res.json(result)
})

router.get('/me', requireAuth, async (req, res) => {
  const user = await authService.getMe(currentUserId(req))
  res.json({ user })
})

export default router
