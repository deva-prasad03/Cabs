import { Router } from 'express'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { getReminders } from './reminders.service'

const router = Router()
router.use(requireAuth)

router.get('/', async (req, res) => {
  res.json({ items: await getReminders(currentUserId(req)) })
})

export default router
