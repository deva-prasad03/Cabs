import bcrypt from 'bcryptjs'
import { prisma } from '../../lib/prisma'
import { ApiError } from '../../middleware/error'
import { serializeUser } from '../../utils/serialize'

type ProfileInput = {
  name?: string
  phone?: string | null
  licenseNumber?: string | null
  licenseExpiry?: string | null
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new ApiError(404, 'User not found')
  return serializeUser(user)
}

export async function updateProfile(userId: string, input: ProfileInput) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.licenseNumber !== undefined
        ? { licenseNumber: input.licenseNumber }
        : {}),
      ...(input.licenseExpiry !== undefined
        ? {
            licenseExpiry: input.licenseExpiry
              ? new Date(`${input.licenseExpiry}T00:00:00.000Z`)
              : null,
          }
        : {}),
    },
  })
  return serializeUser(user)
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new ApiError(404, 'User not found')

  const valid = await bcrypt.compare(currentPassword, user.passwordHash)
  if (!valid) throw new ApiError(400, 'Current password is incorrect')

  const passwordHash = await bcrypt.hash(newPassword, 12)
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } })
}
