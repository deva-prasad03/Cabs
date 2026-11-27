import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { ApiError } from './error'

declare global {
  namespace Express {
    interface Request {
      userId?: string
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required')
  }

  const token = header.slice('Bearer '.length)

  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    if (typeof payload === 'string' || !payload.sub) {
      throw new Error('Invalid payload')
    }
    req.userId = payload.sub
    next()
  } catch {
    throw new ApiError(401, 'Session expired or invalid. Please sign in again.')
  }
}

export function currentUserId(req: Request): string {
  if (!req.userId) {
    throw new ApiError(401, 'Authentication required')
  }
  return req.userId
}
