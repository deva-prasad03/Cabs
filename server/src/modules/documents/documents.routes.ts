import { Router } from 'express'
import { z } from 'zod'
import { currentUserId, requireAuth } from '../../middleware/auth'
import { parse } from '../../utils/parse'
import * as documentService from './documents.service'
import type { DocumentInput } from './documents.service'

const router = Router()
router.use(requireAuth)

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

const documentSchema = z.object({
  vehicleId: z.string().min(1).nullable().optional(),
  type: z.enum(['RC', 'INSURANCE', 'LICENSE', 'PERMIT', 'POLLUTION', 'OTHER']),
  number: z.string().trim().max(80).nullable().optional(),
  fileUrl: z.string().trim().max(500).nullable().optional(),
  issuedAt: dateOnly.nullable().optional(),
  expiresAt: dateOnly.nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
})

router.get('/', async (req, res) => {
  res.json({ items: await documentService.listDocuments(currentUserId(req)) })
})

router.post('/', async (req, res) => {
  const input = parse(documentSchema, req.body) as unknown as DocumentInput
  res.status(201).json({
    item: await documentService.createDocument(currentUserId(req), input),
  })
})

router.put('/:id', async (req, res) => {
  const input = parse(documentSchema, req.body) as unknown as DocumentInput
  res.json({
    item: await documentService.updateDocument(
      currentUserId(req),
      req.params.id,
      input,
    ),
  })
})

router.delete('/:id', async (req, res) => {
  await documentService.deleteDocument(currentUserId(req), req.params.id)
  res.status(204).send()
})

export default router
