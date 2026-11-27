import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { uploadsDir } from '../../config/paths'
import { requireAuth } from '../../middleware/auth'
import { ApiError } from '../../middleware/error'

fs.mkdirSync(uploadsDir, { recursive: true })

const allowedExtensions = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.pdf',
])

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadsDir),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    callback(null, `${Date.now()}-${crypto.randomUUID()}${extension}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    if (!allowedExtensions.has(extension)) {
      callback(new ApiError(400, 'Upload a JPG, PNG, WEBP or PDF file'))
      return
    }
    callback(null, true)
  },
})

const router = Router()

router.post('/', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) throw new ApiError(400, 'No file uploaded')
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    name: req.file.originalname,
    size: req.file.size,
  })
})

export default router
