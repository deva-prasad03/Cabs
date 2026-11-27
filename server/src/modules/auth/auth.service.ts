import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env'
import { prisma } from '../../lib/prisma'
import { ApiError } from '../../middleware/error'
import { serializeUser } from '../../utils/serialize'

const SALT_ROUNDS = 12

export function signToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: '7d',
  })
}

export async function needsSetup(): Promise<boolean> {
  const count = await prisma.user.count()
  return count === 0
}

type SetupInput = {
  name: string
  email: string
  phone?: string
  password: string
}

export async function setup(input: SetupInput) {
  if (!(await needsSetup())) {
    throw new ApiError(403, 'This app is already set up. Please sign in.')
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS)
  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email: input.email,
      phone: input.phone?.trim() || null,
      passwordHash,
    },
  })

  return { token: signToken(user.id), user: serializeUser(user) }
}

type LoginInput = {
  email: string
  password: string
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  })

  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid email or password')
  }

  return { token: signToken(user.id), user: serializeUser(user) }
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new ApiError(404, 'User not found')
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

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS)
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } })
}
