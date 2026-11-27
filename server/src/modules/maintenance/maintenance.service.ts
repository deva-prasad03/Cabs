import {
  ExpenseCategory,
  MaintenanceType,
  Prisma,
} from '../../generated/prisma/client'
import { prisma } from '../../lib/prisma'
import { ApiError } from '../../middleware/error'
import { parseDateOnly } from '../../utils/dates'
import { serializeMaintenance } from '../../utils/serialize'

const vehicleSelect = {
  select: { id: true, name: true, registrationNo: true },
} as const

export type MaintenanceInput = {
  vehicleId: string
  type: MaintenanceType
  description: string
  cost: number
  odometer?: number | null
  performedAt: string
  nextDueDate?: string | null
  nextDueOdometer?: number | null
  notes?: string | null
}

function expenseCategoryFor(type: MaintenanceType): ExpenseCategory {
  if (type === 'REPAIR') return ExpenseCategory.REPAIR
  if (type === 'INSURANCE') return ExpenseCategory.INSURANCE
  return ExpenseCategory.MAINTENANCE
}

function buildData(input: MaintenanceInput) {
  return {
    vehicleId: input.vehicleId,
    type: input.type,
    description: input.description.trim(),
    cost: input.cost,
    odometer: input.odometer ?? null,
    performedAt: parseDateOnly(input.performedAt),
    nextDueDate: input.nextDueDate ? parseDateOnly(input.nextDueDate) : null,
    nextDueOdometer: input.nextDueOdometer ?? null,
    notes: input.notes?.trim() || null,
  }
}

async function assertVehicle(userId: string, vehicleId: string) {
  const vehicle = await prisma.vehicle.findFirst({ where: { id: vehicleId, userId } })
  if (!vehicle) throw new ApiError(404, 'Vehicle not found')
  return vehicle
}

export async function listMaintenance(userId: string) {
  const records = await prisma.maintenanceRecord.findMany({
    where: { userId },
    include: { vehicle: vehicleSelect },
    orderBy: [{ performedAt: 'desc' }, { createdAt: 'desc' }],
  })
  return records.map(serializeMaintenance)
}

export async function getMaintenance(userId: string, id: string) {
  const record = await prisma.maintenanceRecord.findFirst({
    where: { id, userId },
    include: { vehicle: vehicleSelect },
  })
  if (!record) throw new ApiError(404, 'Maintenance record not found')
  return serializeMaintenance(record)
}

export async function createMaintenance(userId: string, input: MaintenanceInput) {
  const vehicle = await assertVehicle(userId, input.vehicleId)
  const data = buildData(input)

  return prisma.$transaction(async (tx) => {
    let expenseId: string | null = null

    if (input.cost > 0) {
      const expense = await tx.expense.create({
        data: {
          userId,
          vehicleId: input.vehicleId,
          category: expenseCategoryFor(input.type),
          expenseDate: data.performedAt,
          amount: input.cost,
          odometer: input.odometer ?? null,
          notes: `Maintenance · ${data.description}`,
        },
      })
      expenseId = expense.id
    }

    const record = await tx.maintenanceRecord.create({
      data: { userId, ...data, expenseId },
      include: { vehicle: vehicleSelect },
    })

    if (data.odometer && data.odometer > vehicle.currentOdometer) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { currentOdometer: data.odometer },
      })
    }

    return serializeMaintenance(record)
  })
}

export async function updateMaintenance(
  userId: string,
  id: string,
  input: MaintenanceInput,
) {
  const existing = await prisma.maintenanceRecord.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Maintenance record not found')
  const vehicle = await assertVehicle(userId, input.vehicleId)
  const data = buildData(input)

  return prisma.$transaction(async (tx) => {
    let expenseId = existing.expenseId

    if (input.cost > 0) {
      if (expenseId) {
        await tx.expense.update({
          where: { id: expenseId },
          data: {
            vehicleId: input.vehicleId,
            category: expenseCategoryFor(input.type),
            expenseDate: data.performedAt,
            amount: input.cost,
            odometer: input.odometer ?? null,
            notes: `Maintenance · ${data.description}`,
          },
        })
      } else {
        const expense = await tx.expense.create({
          data: {
            userId,
            vehicleId: input.vehicleId,
            category: expenseCategoryFor(input.type),
            expenseDate: data.performedAt,
            amount: input.cost,
            odometer: input.odometer ?? null,
            notes: `Maintenance · ${data.description}`,
          },
        })
        expenseId = expense.id
      }
    } else if (expenseId) {
      await tx.expense.delete({ where: { id: expenseId } })
      expenseId = null
    }

    const record = await tx.maintenanceRecord.update({
      where: { id },
      data: { ...data, expenseId },
      include: { vehicle: vehicleSelect },
    })

    if (data.odometer && data.odometer > vehicle.currentOdometer) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { currentOdometer: data.odometer },
      })
    }

    return serializeMaintenance(record)
  })
}

export async function deleteMaintenance(userId: string, id: string) {
  const existing = await prisma.maintenanceRecord.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Maintenance record not found')

  await prisma.$transaction(async (tx) => {
    await tx.maintenanceRecord.delete({ where: { id } })
    if (existing.expenseId) {
      await tx.expense.deleteMany({ where: { id: existing.expenseId } })
    }
  })
}
