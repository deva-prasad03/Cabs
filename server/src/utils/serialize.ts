import type {
  Document,
  Expense,
  MaintenanceRecord,
  Trip,
  User,
  Vehicle,
} from '../generated/prisma/client'

type DecimalLike = { toNumber(): number } | number | null | undefined

export function num(value: DecimalLike): number {
  if (value === null || value === undefined) return 0
  return typeof value === 'number' ? value : value.toNumber()
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function serializeUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    licenseNumber: user.licenseNumber,
    licenseExpiry: user.licenseExpiry?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

export function serializeVehicle(vehicle: Vehicle) {
  return {
    ...vehicle,
    ratePerKm: num(vehicle.ratePerKm),
    baseFare: num(vehicle.baseFare),
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
  }
}

type VehicleSummary = {
  id: string
  name: string
  registrationNo: string
} | null

type TripWithVehicle = Trip & { vehicle?: VehicleSummary }

export function serializeTrip(trip: TripWithVehicle) {
  const grossAmount = round2(
    num(trip.fareAmount) +
      num(trip.tipAmount) +
      num(trip.tollAmount) +
      num(trip.parkingAmount) +
      num(trip.otherCharges) -
      num(trip.discount),
  )
  const netEarning = round2(grossAmount - num(trip.driverFee))

  return {
    ...trip,
    vehicle: trip.vehicle ?? null,
    distanceKm: num(trip.distanceKm),
    fareAmount: num(trip.fareAmount),
    tipAmount: num(trip.tipAmount),
    tollAmount: num(trip.tollAmount),
    parkingAmount: num(trip.parkingAmount),
    otherCharges: num(trip.otherCharges),
    discount: num(trip.discount),
    driverFee: num(trip.driverFee),
    amountReceived: num(trip.amountReceived),
    pendingAmount: num(trip.pendingAmount),
    grossAmount,
    netEarning,
    tripDate: trip.tripDate.toISOString(),
    startedAt: trip.startedAt?.toISOString() ?? null,
    endedAt: trip.endedAt?.toISOString() ?? null,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  }
}

type ExpenseWithRelations = Expense & {
  vehicle?: VehicleSummary
  trip?: { id: string; customerName: string | null } | null
}

export function serializeExpense(expense: ExpenseWithRelations) {
  return {
    ...expense,
    vehicle: expense.vehicle ?? null,
    trip: expense.trip ?? null,
    amount: num(expense.amount),
    litres: expense.litres === null ? null : num(expense.litres),
    expenseDate: expense.expenseDate.toISOString(),
    createdAt: expense.createdAt.toISOString(),
    updatedAt: expense.updatedAt.toISOString(),
  }
}

type MaintenanceWithVehicle = MaintenanceRecord & {
  vehicle?: VehicleSummary
}

export function serializeMaintenance(record: MaintenanceWithVehicle) {
  return {
    ...record,
    vehicle: record.vehicle ?? null,
    cost: num(record.cost),
    performedAt: record.performedAt.toISOString(),
    nextDueDate: record.nextDueDate?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }
}

type DocumentWithVehicle = Document & { vehicle?: VehicleSummary }

export function serializeDocument(document: DocumentWithVehicle) {
  return {
    ...document,
    vehicle: document.vehicle ?? null,
    issuedAt: document.issuedAt?.toISOString() ?? null,
    expiresAt: document.expiresAt?.toISOString() ?? null,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  }
}
