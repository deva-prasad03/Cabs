import { prisma } from '../../lib/prisma'
import { ApiError } from '../../middleware/error'
import { num, round2, serializeVehicle } from '../../utils/serialize'

type VehicleInput = {
  name: string
  make: string
  model: string
  year: number
  registrationNo: string
  fuelType: 'PETROL' | 'DIESEL' | 'CNG' | 'EV' | 'HYBRID'
  ownership: 'OWNED' | 'FINANCED' | 'LEASED'
  currentOdometer: number
  ratePerKm: number
  baseFare: number
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
  notes?: string | null
}

type TripSums = {
  vehicleId: string | null
  _count: { _all: number }
  _sum: {
    distanceKm: unknown
    fareAmount: unknown
    tipAmount: unknown
    tollAmount: unknown
    parkingAmount: unknown
    otherCharges: unknown
    discount: unknown
    driverFee: unknown
    pendingAmount: unknown
  }
}

function tripStatsFrom(sum: TripSums) {
  const gross =
    num(sum._sum.fareAmount as never) +
    num(sum._sum.tipAmount as never) +
    num(sum._sum.tollAmount as never) +
    num(sum._sum.parkingAmount as never) +
    num(sum._sum.otherCharges as never) -
    num(sum._sum.discount as never)
  const net = gross - num(sum._sum.driverFee as never)

  return {
    trips: sum._count._all,
    distanceKm: round2(num(sum._sum.distanceKm as never)),
    grossEarnings: round2(gross),
    netEarnings: round2(net),
    pendingPayments: round2(num(sum._sum.pendingAmount as never)),
  }
}

export async function listVehicles(userId: string) {
  const [vehicles, tripSums, expenseSums] = await Promise.all([
    prisma.vehicle.findMany({
      where: { userId },
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: {
          select: { trips: true, expenses: true, maintenance: true, documents: true },
        },
      },
    }),
    prisma.trip.groupBy({
      by: ['vehicleId'],
      where: { userId, vehicleId: { not: null } },
      _count: { _all: true },
      _sum: {
        distanceKm: true,
        fareAmount: true,
        tipAmount: true,
        tollAmount: true,
        parkingAmount: true,
        otherCharges: true,
        discount: true,
        driverFee: true,
        pendingAmount: true,
      },
    }),
    prisma.expense.groupBy({
      by: ['vehicleId'],
      where: { userId, vehicleId: { not: null } },
      _sum: { amount: true },
    }),
  ])

  const tripMap = new Map(
    (tripSums as unknown as TripSums[])
      .filter((row) => row.vehicleId)
      .map((row) => [row.vehicleId as string, tripStatsFrom(row)]),
  )
  const expenseMap = new Map(
    expenseSums
      .filter((row) => row.vehicleId)
      .map((row) => [row.vehicleId as string, num(row._sum.amount)]),
  )

  return vehicles.map((vehicle) => {
    const tripStats = tripMap.get(vehicle.id) ?? {
      trips: 0,
      distanceKm: 0,
      grossEarnings: 0,
      netEarnings: 0,
      pendingPayments: 0,
    }
    const expenses = round2(expenseMap.get(vehicle.id) ?? 0)
    return {
      ...serializeVehicle(vehicle),
      counts: vehicle._count,
      stats: {
        ...tripStats,
        expenses,
        netProfit: round2(tripStats.netEarnings - expenses),
      },
    }
  })
}

export async function getVehicle(userId: string, id: string) {
  const vehicle = await prisma.vehicle.findFirst({
    where: { id, userId },
    include: {
      _count: {
        select: { trips: true, expenses: true, maintenance: true, documents: true },
      },
    },
  })
  if (!vehicle) throw new ApiError(404, 'Vehicle not found')

  const [tripSums, expenseSum] = await Promise.all([
    prisma.trip.aggregate({
      where: { userId, vehicleId: id },
      _count: { _all: true },
      _sum: {
        distanceKm: true,
        fareAmount: true,
        tipAmount: true,
        tollAmount: true,
        parkingAmount: true,
        otherCharges: true,
        discount: true,
        driverFee: true,
        pendingAmount: true,
      },
    }),
    prisma.expense.aggregate({
      where: { userId, vehicleId: id },
      _sum: { amount: true },
    }),
  ])

  const gross =
    num(tripSums._sum.fareAmount) +
    num(tripSums._sum.tipAmount) +
    num(tripSums._sum.tollAmount) +
    num(tripSums._sum.parkingAmount) +
    num(tripSums._sum.otherCharges) -
    num(tripSums._sum.discount)
  const net = gross - num(tripSums._sum.driverFee)
  const expenses = num(expenseSum._sum.amount)

  return {
    ...serializeVehicle(vehicle),
    counts: vehicle._count,
    stats: {
      trips: tripSums._count._all,
      distanceKm: round2(num(tripSums._sum.distanceKm)),
      grossEarnings: round2(gross),
      netEarnings: round2(net),
      expenses: round2(expenses),
      netProfit: round2(net - expenses),
      pendingPayments: round2(num(tripSums._sum.pendingAmount)),
    },
  }
}

export async function createVehicle(userId: string, input: VehicleInput) {
  const vehicle = await prisma.vehicle.create({
    data: {
      userId,
      ...input,
      registrationNo: input.registrationNo.toUpperCase(),
      notes: input.notes || null,
    },
  })
  return serializeVehicle(vehicle)
}

export async function updateVehicle(
  userId: string,
  id: string,
  input: Partial<VehicleInput>,
) {
  const existing = await prisma.vehicle.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Vehicle not found')

  const vehicle = await prisma.vehicle.update({
    where: { id },
    data: {
      ...input,
      ...(input.registrationNo
        ? { registrationNo: input.registrationNo.toUpperCase() }
        : {}),
    },
  })
  return serializeVehicle(vehicle)
}

export async function deleteVehicle(userId: string, id: string) {
  const existing = await prisma.vehicle.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Vehicle not found')
  await prisma.vehicle.delete({ where: { id } })
}
