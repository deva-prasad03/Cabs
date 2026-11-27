import {
  PaymentMethod,
  PaymentStatus,
  TripMode,
  TripStatus,
} from '../../generated/prisma/client'
import { prisma } from '../../lib/prisma'
import { eachDate, formatDateOnly } from '../../utils/dates'
import { tripGross, tripNet } from '../../utils/finance'
import { num, round2, serializeTrip } from '../../utils/serialize'

const vehicleSelect = {
  select: { id: true, name: true, registrationNo: true },
} as const

const MODES: TripMode[] = [
  TripMode.OWN_VEHICLE_SELF,
  TripMode.OWN_VEHICLE_HIRED_DRIVER,
  TripMode.OTHER_VEHICLE_SELF,
]

const PAYMENT_METHODS: PaymentMethod[] = [
  PaymentMethod.CASH,
  PaymentMethod.UPI,
  PaymentMethod.CARD,
  PaymentMethod.BANK,
  PaymentMethod.OTHER,
]

const MODE_LABELS: Record<string, string> = {
  OWN_VEHICLE_SELF: 'Own car · self driven',
  OWN_VEHICLE_HIRED_DRIVER: 'Own car · hired driver',
  OTHER_VEHICLE_SELF: 'Acting driver · other car',
}

function monthKeys(from: Date, to: Date): string[] {
  const keys: string[] = []
  let year = from.getUTCFullYear()
  let month = from.getUTCMonth()
  const endYear = to.getUTCFullYear()
  const endMonth = to.getUTCMonth()

  while (year < endYear || (year === endYear && month <= endMonth)) {
    keys.push(`${year}-${String(month + 1).padStart(2, '0')}`)
    month += 1
    if (month > 11) {
      month = 0
      year += 1
    }
  }
  return keys
}

export async function getReport(userId: string, from: Date, to: Date) {
  const [trips, expenses, vehicles] = await Promise.all([
    prisma.trip.findMany({
      where: { userId, tripDate: { gte: from, lte: to } },
      include: { vehicle: vehicleSelect },
      orderBy: [{ tripDate: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.expense.findMany({
      where: { userId, expenseDate: { gte: from, lte: to } },
      select: {
        expenseDate: true,
        category: true,
        amount: true,
        vehicleId: true,
      },
    }),
    prisma.vehicle.findMany({
      where: { userId },
      select: { id: true, name: true, registrationNo: true },
      orderBy: { createdAt: 'asc' },
    }),
  ])

  const completed = trips.filter((trip) => trip.status === TripStatus.COMPLETED)
  const cancelled = trips.filter((trip) => trip.status === TripStatus.CANCELLED)

  const grossEarnings = round2(
    completed.reduce((sum, trip) => sum + tripGross(trip), 0),
  )
  const driverFees = round2(
    completed.reduce((sum, trip) => sum + num(trip.driverFee), 0),
  )
  const netEarnings = round2(grossEarnings - driverFees)
  const totalExpenses = round2(
    expenses.reduce((sum, expense) => sum + num(expense.amount), 0),
  )
  const distanceKm = round2(
    completed.reduce((sum, trip) => sum + num(trip.distanceKm), 0),
  )
  const pendingPayments = round2(
    completed.reduce((sum, trip) => sum + num(trip.pendingAmount), 0),
  )

  const months = monthKeys(from, to).map((month) => ({
    month,
    trips: 0,
    distanceKm: 0,
    earnings: 0,
    expenses: 0,
    net: 0,
  }))
  const monthMap = new Map(months.map((entry) => [entry.month, entry]))

  for (const trip of completed) {
    const entry = monthMap.get(formatDateOnly(trip.tripDate).slice(0, 7))
    if (entry) {
      entry.trips += 1
      entry.distanceKm = round2(entry.distanceKm + num(trip.distanceKm))
      entry.earnings = round2(entry.earnings + tripNet(trip))
    }
  }
  for (const expense of expenses) {
    const entry = monthMap.get(formatDateOnly(expense.expenseDate).slice(0, 7))
    if (entry) {
      entry.expenses = round2(entry.expenses + num(expense.amount))
    }
  }
  for (const entry of months) {
    entry.net = round2(entry.earnings - entry.expenses)
  }

  const byMode = MODES.map((mode) => {
    const matching = completed.filter((trip) => trip.mode === mode)
    return {
      mode,
      trips: matching.length,
      distanceKm: round2(
        matching.reduce((sum, trip) => sum + num(trip.distanceKm), 0),
      ),
      grossEarnings: round2(
        matching.reduce((sum, trip) => sum + tripGross(trip), 0),
      ),
      netEarnings: round2(
        matching.reduce((sum, trip) => sum + tripNet(trip), 0),
      ),
    }
  })

  const categoryTotals = new Map<string, number>()
  for (const expense of expenses) {
    categoryTotals.set(
      expense.category,
      round2((categoryTotals.get(expense.category) ?? 0) + num(expense.amount)),
    )
  }
  const byCategory = [...categoryTotals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)

  const byPaymentMethod = PAYMENT_METHODS.map((method) => {
    const matching = completed.filter((trip) => trip.paymentMethod === method)
    return {
      method,
      trips: matching.length,
      amount: round2(matching.reduce((sum, trip) => sum + tripGross(trip), 0)),
    }
  }).filter((row) => row.trips > 0)

  const paymentStatuses: PaymentStatus[] = [
    PaymentStatus.PAID,
    PaymentStatus.PARTIAL,
    PaymentStatus.PENDING,
  ]
  const byPaymentStatus = paymentStatuses.map((status) => {
    const matching = completed.filter((trip) => trip.paymentStatus === status)
    return {
      status,
      count: matching.length,
      amount: round2(matching.reduce((sum, trip) => sum + tripGross(trip), 0)),
    }
  })

  const vehicleRows = new Map(
    vehicles.map((vehicle) => [
      vehicle.id,
      {
        id: vehicle.id as string | null,
        name: vehicle.name,
        registrationNo: vehicle.registrationNo,
        trips: 0,
        distanceKm: 0,
        earnings: 0,
        expenses: 0,
        net: 0,
      },
    ]),
  )

  for (const trip of completed) {
    const key = trip.vehicleId ?? '__external__'
    if (!trip.vehicleId) {
      if (!vehicleRows.has(key)) {
        vehicleRows.set(key, {
          id: null,
          name: 'Acting driver · other car',
          registrationNo: '—',
          trips: 0,
          distanceKm: 0,
          earnings: 0,
          expenses: 0,
          net: 0,
        })
      }
    }
    const row = vehicleRows.get(key)
    if (!row) continue
    row.trips += 1
    row.distanceKm = round2(row.distanceKm + num(trip.distanceKm))
    row.earnings = round2(row.earnings + tripNet(trip))
  }
  for (const expense of expenses) {
    if (!expense.vehicleId) continue
    const row = vehicleRows.get(expense.vehicleId)
    if (!row) continue
    row.expenses = round2(row.expenses + num(expense.amount))
  }
  for (const row of vehicleRows.values()) {
    row.net = round2(row.earnings - row.expenses)
  }

  const daily = eachDate(from, to).map((date) => ({
    date,
    earnings: 0,
    expenses: 0,
    trips: 0,
  }))
  const dailyMap = new Map(daily.map((entry) => [entry.date, entry]))
  for (const trip of completed) {
    const entry = dailyMap.get(formatDateOnly(trip.tripDate))
    if (entry) {
      entry.earnings = round2(entry.earnings + tripNet(trip))
      entry.trips += 1
    }
  }
  for (const expense of expenses) {
    const entry = dailyMap.get(formatDateOnly(expense.expenseDate))
    if (entry) entry.expenses = round2(entry.expenses + num(expense.amount))
  }

  const topTrips = [...completed]
    .sort((a, b) => tripNet(b) - tripNet(a))
    .slice(0, 5)
    .map(serializeTrip)

  return {
    range: { from: formatDateOnly(from), to: formatDateOnly(to) },
    totals: {
      trips: completed.length,
      cancelledTrips: cancelled.length,
      distanceKm,
      grossEarnings,
      driverFees,
      netEarnings,
      expenses: totalExpenses,
      netProfit: round2(netEarnings - totalExpenses),
      pendingPayments,
      avgTripValue:
        completed.length > 0 ? round2(grossEarnings / completed.length) : 0,
      avgRatePerKm: distanceKm > 0 ? round2(netEarnings / distanceKm) : 0,
    },
    months,
    daily,
    byMode,
    byCategory,
    byPaymentMethod,
    byPaymentStatus,
    byVehicle: [...vehicleRows.values()],
    topTrips,
  }
}

export async function getTripExport(userId: string, from: Date, to: Date) {
  const trips = await prisma.trip.findMany({
    where: { userId, tripDate: { gte: from, lte: to } },
    include: { vehicle: vehicleSelect },
    orderBy: [{ tripDate: 'asc' }, { createdAt: 'asc' }],
  })

  return trips.map((trip) => {
    const item = serializeTrip(trip)
    return {
      date: item.tripDate.slice(0, 10),
      mode: MODE_LABELS[item.mode] ?? item.mode,
      status: item.status,
      vehicle: item.vehicle
        ? `${item.vehicle.name} (${item.vehicle.registrationNo})`
        : item.externalVehicle ?? '',
      owner: item.vehicleOwner ?? '',
      driver: item.hiredDriverName ?? '',
      customer: item.customerName ?? '',
      route: [item.startLocation, item.endLocation].filter(Boolean).join(' → '),
      distanceKm: item.distanceKm,
      fare: item.fareAmount,
      tip: item.tipAmount,
      toll: item.tollAmount,
      parking: item.parkingAmount,
      other: item.otherCharges,
      discount: item.discount,
      driverFee: item.driverFee,
      gross: item.grossAmount,
      received: item.amountReceived,
      pending: item.pendingAmount,
      paymentStatus: item.paymentStatus,
      paymentMethod: item.paymentMethod,
    }
  })
}

export async function getExpenseExport(userId: string, from: Date, to: Date) {
  const expenses = await prisma.expense.findMany({
    where: { userId, expenseDate: { gte: from, lte: to } },
    include: {
      vehicle: vehicleSelect,
      trip: { select: { id: true, customerName: true } },
    },
    orderBy: [{ expenseDate: 'asc' }, { createdAt: 'asc' }],
  })

  return expenses.map((expense) => ({
    date: expense.expenseDate.toISOString().slice(0, 10),
    category: expense.category,
    vehicle: expense.vehicle
      ? `${expense.vehicle.name} (${expense.vehicle.registrationNo})`
      : '',
    trip: expense.trip?.customerName ?? '',
    amount: num(expense.amount),
    litres: expense.litres == null ? '' : num(expense.litres),
    odometer: expense.odometer ?? '',
    notes: expense.notes ?? '',
  }))
}

export async function getMaintenanceExport(userId: string, from: Date, to: Date) {
  const records = await prisma.maintenanceRecord.findMany({
    where: { userId, performedAt: { gte: from, lte: to } },
    include: { vehicle: vehicleSelect },
    orderBy: [{ performedAt: 'asc' }, { createdAt: 'asc' }],
  })

  return records.map((record) => ({
    date: record.performedAt.toISOString().slice(0, 10),
    vehicle: `${record.vehicle.name} (${record.vehicle.registrationNo})`,
    type: record.type,
    description: record.description,
    cost: num(record.cost),
    odometer: record.odometer ?? '',
    nextDueDate: record.nextDueDate?.toISOString().slice(0, 10) ?? '',
    nextDueOdometer: record.nextDueOdometer ?? '',
    notes: record.notes ?? '',
  }))
}
