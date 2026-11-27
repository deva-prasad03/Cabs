import {
  ExpenseCategory,
  Prisma,
} from '../../generated/prisma/client'
import { prisma } from '../../lib/prisma'
import { ApiError } from '../../middleware/error'
import { parseDateOnly } from '../../utils/dates'
import { serializeExpense } from '../../utils/serialize'

const vehicleSelect = {
  select: { id: true, name: true, registrationNo: true },
} as const

const tripSelect = {
  select: { id: true, customerName: true },
} as const

export type ExpenseInput = {
  vehicleId?: string | null
  tripId?: string | null
  category: ExpenseCategory
  expenseDate: string
  amount: number
  litres?: number | null
  odometer?: number | null
  notes?: string | null
  receiptUrl?: string | null
}

export type ExpenseFilters = {
  page: number
  pageSize: number
  from?: string
  to?: string
  vehicleId?: string
  tripId?: string
  category?: ExpenseCategory
  search?: string
}

async function validateLinks(userId: string, input: ExpenseInput) {
  if (input.vehicleId) {
    const vehicle = await prisma.vehicle.findFirst({
      where: { id: input.vehicleId, userId },
    })
    if (!vehicle) throw new ApiError(404, 'Vehicle not found')
  }

  if (input.tripId) {
    const trip = await prisma.trip.findFirst({
      where: { id: input.tripId, userId },
    })
    if (!trip) throw new ApiError(404, 'Trip not found')
  }
}

function buildData(input: ExpenseInput) {
  return {
    vehicleId: input.vehicleId || null,
    tripId: input.tripId || null,
    category: input.category,
    expenseDate: parseDateOnly(input.expenseDate),
    amount: input.amount,
    litres: input.litres ?? null,
    odometer: input.odometer ?? null,
    notes: input.notes?.trim() || null,
    receiptUrl: input.receiptUrl?.trim() || null,
  }
}

async function bumpOdometer(
  tx: Prisma.TransactionClient,
  vehicleId: string | null,
  odometer: number | null | undefined,
) {
  if (!vehicleId || !odometer) return
  const vehicle = await tx.vehicle.findUnique({ where: { id: vehicleId } })
  if (vehicle && odometer > vehicle.currentOdometer) {
    await tx.vehicle.update({
      where: { id: vehicleId },
      data: { currentOdometer: odometer },
    })
  }
}

export async function listExpenses(userId: string, filters: ExpenseFilters) {
  const where: Prisma.ExpenseWhereInput = { userId }

  if (filters.from || filters.to) {
    where.expenseDate = {
      ...(filters.from ? { gte: parseDateOnly(filters.from) } : {}),
      ...(filters.to ? { lte: parseDateOnly(filters.to) } : {}),
    }
  }
  if (filters.vehicleId) where.vehicleId = filters.vehicleId
  if (filters.tripId) where.tripId = filters.tripId
  if (filters.category) where.category = filters.category
  if (filters.search) {
    where.OR = [
      { notes: { contains: filters.search, mode: 'insensitive' } },
      {
        vehicle: {
          is: {
            OR: [
              { name: { contains: filters.search, mode: 'insensitive' } },
              {
                registrationNo: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
            ],
          },
        },
      },
    ]
  }

  const [items, total, totals] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: { vehicle: vehicleSelect, trip: tripSelect },
      orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.expense.count({ where }),
    prisma.expense.aggregate({ where, _sum: { amount: true } }),
  ])

  return {
    items: items.map(serializeExpense),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalAmount: totals._sum.amount ? Number(totals._sum.amount) : 0,
  }
}

export async function getExpense(userId: string, id: string) {
  const expense = await prisma.expense.findFirst({
    where: { id, userId },
    include: { vehicle: vehicleSelect, trip: tripSelect },
  })
  if (!expense) throw new ApiError(404, 'Expense not found')
  return serializeExpense(expense)
}

export async function createExpense(userId: string, input: ExpenseInput) {
  await validateLinks(userId, input)
  const data = buildData(input)

  return prisma.$transaction(async (tx) => {
    const expense = await tx.expense.create({
      data: { userId, ...data },
      include: { vehicle: vehicleSelect, trip: tripSelect },
    })
    await bumpOdometer(tx, data.vehicleId, data.odometer)
    return serializeExpense(expense)
  })
}

export async function updateExpense(
  userId: string,
  id: string,
  input: ExpenseInput,
) {
  const existing = await prisma.expense.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Expense not found')
  await validateLinks(userId, input)
  const data = buildData(input)

  return prisma.$transaction(async (tx) => {
    const expense = await tx.expense.update({
      where: { id },
      data,
      include: { vehicle: vehicleSelect, trip: tripSelect },
    })
    await bumpOdometer(tx, data.vehicleId, data.odometer)
    return serializeExpense(expense)
  })
}

export async function deleteExpense(userId: string, id: string) {
  const existing = await prisma.expense.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Expense not found')
  await prisma.expense.delete({ where: { id } })
}
