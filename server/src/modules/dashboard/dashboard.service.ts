import {
  ExpenseCategory,
  PaymentStatus,
  TripMode,
  TripStatus,
} from '../../generated/prisma/client'
import { prisma } from '../../lib/prisma'
import { addDays, eachDate, formatDateOnly } from '../../utils/dates'
import { percentChange, tripGross, tripNet } from '../../utils/finance'
import { num, round2, serializeTrip } from '../../utils/serialize'
import { getReminders } from '../reminders/reminders.service'

const vehicleSelect = {
  select: { id: true, name: true, registrationNo: true },
} as const

const MODES: TripMode[] = [
  TripMode.OWN_VEHICLE_SELF,
  TripMode.OWN_VEHICLE_HIRED_DRIVER,
  TripMode.OTHER_VEHICLE_SELF,
]

export async function getDashboard(userId: string, from: Date, to: Date) {
  const days = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1
  const previousTo = addDays(from, -1)
  const previousFrom = addDays(previousTo, -(days - 1))

  const [trips, expenses, vehicles, previousTrips, previousExpenses, reminders] =
    await Promise.all([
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
        select: {
          id: true,
          name: true,
          registrationNo: true,
          currentOdometer: true,
          status: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.trip.findMany({
        where: {
          userId,
          status: TripStatus.COMPLETED,
          tripDate: { gte: previousFrom, lte: previousTo },
        },
        select: {
          fareAmount: true,
          tipAmount: true,
          tollAmount: true,
          parkingAmount: true,
          otherCharges: true,
          discount: true,
          driverFee: true,
        },
      }),
      prisma.expense.findMany({
        where: { userId, expenseDate: { gte: previousFrom, lte: previousTo } },
        select: { amount: true },
      }),
      getReminders(userId),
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
  const fuelExpenses = round2(
    expenses
      .filter((expense) => expense.category === ExpenseCategory.FUEL)
      .reduce((sum, expense) => sum + num(expense.amount), 0),
  )
  const netProfit = round2(netEarnings - totalExpenses)
  const distanceKm = round2(
    completed.reduce((sum, trip) => sum + num(trip.distanceKm), 0),
  )
  const pendingPayments = round2(
    completed.reduce((sum, trip) => sum + num(trip.pendingAmount), 0),
  )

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
    if (entry) {
      entry.expenses = round2(entry.expenses + num(expense.amount))
    }
  }

  const byMode = MODES.map((mode) => {
    const modeTrips = completed.filter((trip) => trip.mode === mode)
    return {
      mode,
      trips: modeTrips.length,
      distanceKm: round2(
        modeTrips.reduce((sum, trip) => sum + num(trip.distanceKm), 0),
      ),
      netEarnings: round2(
        modeTrips.reduce((sum, trip) => sum + tripNet(trip), 0),
      ),
    }
  })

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

  const vehicleRows = new Map(
    vehicles.map((vehicle) => [
      vehicle.id,
      {
        id: vehicle.id,
        name: vehicle.name,
        registrationNo: vehicle.registrationNo,
        currentOdometer: vehicle.currentOdometer,
        status: vehicle.status,
        trips: 0,
        distanceKm: 0,
        netEarnings: 0,
        expenses: 0,
        netProfit: 0,
      },
    ]),
  )

  for (const trip of completed) {
    if (!trip.vehicleId) continue
    const row = vehicleRows.get(trip.vehicleId)
    if (!row) continue
    row.trips += 1
    row.distanceKm = round2(row.distanceKm + num(trip.distanceKm))
    row.netEarnings = round2(row.netEarnings + tripNet(trip))
  }
  for (const expense of expenses) {
    if (!expense.vehicleId) continue
    const row = vehicleRows.get(expense.vehicleId)
    if (!row) continue
    row.expenses = round2(row.expenses + num(expense.amount))
  }
  for (const row of vehicleRows.values()) {
    row.netProfit = round2(row.netEarnings - row.expenses)
  }

  const externalTrips = completed.filter((trip) => !trip.vehicleId)
  const externalWork = {
    trips: externalTrips.length,
    distanceKm: round2(
      externalTrips.reduce((sum, trip) => sum + num(trip.distanceKm), 0),
    ),
    netEarnings: round2(
      externalTrips.reduce((sum, trip) => sum + tripNet(trip), 0),
    ),
  }

  const previousGross = round2(
    previousTrips.reduce((sum, trip) => sum + tripGross(trip), 0),
  )
  const previousFees = round2(
    previousTrips.reduce((sum, trip) => sum + num(trip.driverFee), 0),
  )
  const previousNet = round2(previousGross - previousFees)
  const previousExpenseTotal = round2(
    previousExpenses.reduce((sum, expense) => sum + num(expense.amount), 0),
  )

  const activeDays = new Set(
    completed.map((trip) => formatDateOnly(trip.tripDate)),
  ).size

  return {
    range: { from: formatDateOnly(from), to: formatDateOnly(to), days },
    totals: {
      trips: completed.length,
      cancelledTrips: cancelled.length,
      distanceKm,
      grossEarnings,
      driverFees,
      netEarnings,
      expenses: totalExpenses,
      fuelExpenses,
      netProfit,
      pendingPayments,
      avgEarningPerTrip:
        completed.length > 0 ? round2(netEarnings / completed.length) : 0,
      activeDays,
      paidTrips: completed.filter((trip) => trip.paymentStatus === PaymentStatus.PAID)
        .length,
    },
    comparison: {
      netEarnings: percentChange(netEarnings, previousNet),
      expenses: percentChange(totalExpenses, previousExpenseTotal),
      netProfit: percentChange(netProfit, previousNet - previousExpenseTotal),
      trips: percentChange(completed.length, previousTrips.length),
    },
    daily,
    byMode,
    byPaymentStatus,
    byCategory,
    vehicles: [...vehicleRows.values()],
    externalWork,
    recentTrips: trips.slice(0, 6).map(serializeTrip),
    reminders: reminders,
  }
}
