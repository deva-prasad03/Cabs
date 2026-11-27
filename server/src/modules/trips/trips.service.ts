import {
  PaymentMethod,
  PaymentStatus,
  Prisma,
  TripMode,
  TripStatus,
} from '../../generated/prisma/client'
import { prisma } from '../../lib/prisma'
import { ApiError } from '../../middleware/error'
import { parseDateOnly } from '../../utils/dates'
import {
  round2,
  serializeExpense,
  serializeTrip,
} from '../../utils/serialize'

const vehicleSelect = {
  select: { id: true, name: true, registrationNo: true },
} as const

export type TripInput = {
  vehicleId?: string | null
  mode: TripMode
  status?: TripStatus
  tripDate: string
  startedAt?: string | null
  endedAt?: string | null
  customerName?: string | null
  customerPhone?: string | null
  startLocation?: string | null
  endLocation?: string | null
  startOdometer?: number | null
  endOdometer?: number | null
  distanceKm?: number
  waitingMinutes?: number
  fareAmount?: number
  tipAmount?: number
  tollAmount?: number
  parkingAmount?: number
  otherCharges?: number
  discount?: number
  driverFee?: number
  amountReceived?: number
  paymentMethod?: PaymentMethod
  hiredDriverName?: string | null
  externalVehicle?: string | null
  vehicleOwner?: string | null
  notes?: string | null
}

function toDate(value: string | null | undefined, field: string): Date | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `${field} is not a valid date`)
  }
  return date
}

function computeTotals(input: TripInput) {
  const gross = Math.max(
    0,
    round2(
      (input.fareAmount ?? 0) +
        (input.tipAmount ?? 0) +
        (input.tollAmount ?? 0) +
        (input.parkingAmount ?? 0) +
        (input.otherCharges ?? 0) -
        (input.discount ?? 0),
    ),
  )
  const received = Math.max(0, input.amountReceived ?? 0)
  const pending = Math.max(0, round2(gross - received))
  const paymentStatus =
    pending <= 0
      ? PaymentStatus.PAID
      : received > 0
        ? PaymentStatus.PARTIAL
        : PaymentStatus.PENDING

  return { gross, received, pending, paymentStatus }
}

function computeDistance(input: TripInput): number {
  if (input.startOdometer != null && input.endOdometer != null) {
    if (input.endOdometer < input.startOdometer) {
      throw new ApiError(400, 'End odometer must be greater than start odometer')
    }
    if (!input.distanceKm) {
      return round2(input.endOdometer - input.startOdometer)
    }
  }
  return round2(Math.max(0, input.distanceKm ?? 0))
}

async function resolveVehicle(userId: string, input: TripInput) {
  if (input.mode === TripMode.OTHER_VEHICLE_SELF) {
    if (!input.externalVehicle?.trim()) {
      throw new ApiError(
        400,
        'Describe the other vehicle when driving someone else’s car',
      )
    }
    return null
  }

  if (!input.vehicleId) {
    throw new ApiError(400, 'Select your vehicle for this trip')
  }

  const vehicle = await prisma.vehicle.findFirst({
    where: { id: input.vehicleId, userId },
  })
  if (!vehicle) throw new ApiError(404, 'Vehicle not found')

  if (
    input.mode === TripMode.OWN_VEHICLE_HIRED_DRIVER &&
    !input.hiredDriverName?.trim()
  ) {
    throw new ApiError(400, 'Enter the hired driver’s name')
  }

  return vehicle
}

function buildData(input: TripInput, vehicleId: string | null) {
  const distanceKm = computeDistance(input)
  const { pending, paymentStatus } = computeTotals(input)

  return {
    vehicleId,
    mode: input.mode,
    status: input.status ?? TripStatus.COMPLETED,
    tripDate: parseDateOnly(input.tripDate),
    startedAt: toDate(input.startedAt, 'Start time'),
    endedAt: toDate(input.endedAt, 'End time'),
    customerName: input.customerName?.trim() || null,
    customerPhone: input.customerPhone?.trim() || null,
    startLocation: input.startLocation?.trim() || null,
    endLocation: input.endLocation?.trim() || null,
    startOdometer: input.startOdometer ?? null,
    endOdometer: input.endOdometer ?? null,
    distanceKm,
    waitingMinutes: input.waitingMinutes ?? 0,
    fareAmount: input.fareAmount ?? 0,
    tipAmount: input.tipAmount ?? 0,
    tollAmount: input.tollAmount ?? 0,
    parkingAmount: input.parkingAmount ?? 0,
    otherCharges: input.otherCharges ?? 0,
    discount: input.discount ?? 0,
    driverFee: input.driverFee ?? 0,
    amountReceived: input.amountReceived ?? 0,
    pendingAmount: pending,
    paymentMethod: input.paymentMethod ?? PaymentMethod.CASH,
    paymentStatus,
    hiredDriverName: input.hiredDriverName?.trim() || null,
    externalVehicle: input.externalVehicle?.trim() || null,
    vehicleOwner: input.vehicleOwner?.trim() || null,
    notes: input.notes?.trim() || null,
  }
}

export type TripFilters = {
  page: number
  pageSize: number
  from?: string
  to?: string
  vehicleId?: string
  mode?: TripMode
  status?: TripStatus
  paymentStatus?: PaymentStatus
  search?: string
}

export async function listTrips(userId: string, filters: TripFilters) {
  const where: Prisma.TripWhereInput = { userId }

  if (filters.from || filters.to) {
    where.tripDate = {
      ...(filters.from ? { gte: parseDateOnly(filters.from) } : {}),
      ...(filters.to ? { lte: parseDateOnly(filters.to) } : {}),
    }
  }
  if (filters.vehicleId) where.vehicleId = filters.vehicleId
  if (filters.mode) where.mode = filters.mode
  if (filters.status) where.status = filters.status
  if (filters.paymentStatus) where.paymentStatus = filters.paymentStatus
  if (filters.search) {
    where.OR = [
      { customerName: { contains: filters.search, mode: 'insensitive' } },
      { startLocation: { contains: filters.search, mode: 'insensitive' } },
      { endLocation: { contains: filters.search, mode: 'insensitive' } },
      { externalVehicle: { contains: filters.search, mode: 'insensitive' } },
      { hiredDriverName: { contains: filters.search, mode: 'insensitive' } },
      { vehicleOwner: { contains: filters.search, mode: 'insensitive' } },
    ]
  }

  const skip = (filters.page - 1) * filters.pageSize

  const [items, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      include: { vehicle: vehicleSelect },
      orderBy: [{ tripDate: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: filters.pageSize,
    }),
    prisma.trip.count({ where }),
  ])

  return {
    items: items.map(serializeTrip),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
  }
}

export async function getTrip(userId: string, id: string) {
  const trip = await prisma.trip.findFirst({
    where: { id, userId },
    include: {
      vehicle: vehicleSelect,
      expenses: {
        include: {
          vehicle: vehicleSelect,
          trip: { select: { id: true, customerName: true } },
        },
        orderBy: { expenseDate: 'desc' },
      },
    },
  })
  if (!trip) throw new ApiError(404, 'Trip not found')

  return {
    ...serializeTrip(trip),
    expenses: trip.expenses.map(serializeExpense),
  }
}

export async function createTrip(userId: string, input: TripInput) {
  const vehicle = await resolveVehicle(userId, input)
  const data = buildData(input, vehicle?.id ?? null)

  return prisma.$transaction(async (tx) => {
    const trip = await tx.trip.create({
      data: { userId, ...data },
      include: { vehicle: vehicleSelect },
    })

    if (
      vehicle &&
      input.endOdometer != null &&
      input.endOdometer > vehicle.currentOdometer
    ) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { currentOdometer: input.endOdometer },
      })
    }

    return serializeTrip(trip)
  })
}

export async function updateTrip(userId: string, id: string, input: TripInput) {
  const existing = await prisma.trip.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Trip not found')

  const vehicle = await resolveVehicle(userId, input)
  const data = buildData(input, vehicle?.id ?? null)

  return prisma.$transaction(async (tx) => {
    const trip = await tx.trip.update({
      where: { id },
      data,
      include: { vehicle: vehicleSelect },
    })

    if (
      vehicle &&
      input.endOdometer != null &&
      input.endOdometer > vehicle.currentOdometer
    ) {
      await tx.vehicle.update({
        where: { id: vehicle.id },
        data: { currentOdometer: input.endOdometer },
      })
    }

    return serializeTrip(trip)
  })
}

export async function deleteTrip(userId: string, id: string) {
  const existing = await prisma.trip.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Trip not found')
  await prisma.trip.delete({ where: { id } })
}
