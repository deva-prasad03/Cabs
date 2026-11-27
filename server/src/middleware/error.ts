import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { Prisma } from '../generated/prisma/client'

export class ApiError extends Error {
  statusCode: number
  details?: unknown

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.details = details
  }
}

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`))
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        message: 'Validation failed',
        details: error.flatten(),
      },
    })
    return
  }

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      error: {
        message: error.message,
        details: error.details,
      },
    })
    return
  }

  if (error instanceof Error && error.name === 'MulterError') {
    res.status(400).json({
      error: { message: 'File upload failed. Maximum file size is 10 MB.' },
    })
    return
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target)
        ? error.meta?.target.join(', ')
        : 'field'
      res.status(409).json({
        error: { message: `A record with this ${target} already exists` },
      })
      return
    }
    if (error.code === 'P2025') {
      res.status(404).json({ error: { message: 'Record not found' } })
      return
    }
    if (error.code === 'P2003') {
      res.status(400).json({
        error: { message: 'This record is still referenced by other data' },
      })
      return
    }
  }

  console.error(error)
  res.status(500).json({ error: { message: 'Internal server error' } })
}
