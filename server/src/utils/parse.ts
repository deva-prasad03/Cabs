import type { ZodType } from 'zod'
import { ApiError } from '../middleware/error'

export function parse<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ApiError(400, 'Validation failed', result.error.flatten())
  }
  return result.data
}
