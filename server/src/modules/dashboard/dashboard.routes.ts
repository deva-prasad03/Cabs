import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { ApiError } from '../../middleware/error'
import { resolveRange, startOfToday, addDays } from '../../utils/dates'
import { parse } from '../../utils/parse'
import { getDashboard } from './dashboard.service'

const router = Router()
router.use(requireAuth)

const querySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

router.get('/', async (req, res) => {
  const query = parse(querySchema, req.query)
  const { from, to } = resolveRange(query.from, query.to, addDays(startOfToday(), -29))
  if (from > to) throw new ApiError(400, 'The start date must be before the end date')
  if (to.getTime() - from.getTime() > 366 * 86_400_000) {
    throw new ApiError(400, 'Choose a range of one year or less')
  }
  res.json(await getDashboard(currentUserId(req), from, to))
})

export default router
