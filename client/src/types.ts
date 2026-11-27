export type TripMode =
  | 'OWN_VEHICLE_SELF'
  | 'OWN_VEHICLE_HIRED_DRIVER'
  | 'OTHER_VEHICLE_SELF'

export type TripStatus = 'COMPLETED' | 'CANCELLED'
export type PaymentStatus = 'PAID' | 'PARTIAL' | 'PENDING'
export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'BANK' | 'OTHER'

export type ExpenseCategory =
  | 'FUEL'
  | 'MAINTENANCE'
  | 'REPAIR'
  | 'TOLL'
  | 'PARKING'
  | 'INSURANCE'
  | 'PERMIT'
  | 'EMI'
  | 'DRIVER_PAYMENT'
  | 'FOOD'
  | 'OTHER'

export type FuelType = 'PETROL' | 'DIESEL' | 'CNG' | 'EV' | 'HYBRID'
export type Ownership = 'OWNED' | 'FINANCED' | 'LEASED'
export type VehicleStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
export type MaintenanceType = 'SERVICE' | 'REPAIR' | 'TYRE' | 'INSURANCE' | 'OTHER'
export type DocumentType = 'RC' | 'INSURANCE' | 'LICENSE' | 'PERMIT' | 'POLLUTION' | 'OTHER'

export type User = {
  id: string
  name: string
  email: string
  phone: string | null
  licenseNumber: string | null
  licenseExpiry: string | null
  createdAt: string
  updatedAt: string
}

export type VehicleStats = {
  trips: number
  distanceKm: number
  grossEarnings: number
  netEarnings: number
  pendingPayments: number
  expenses: number
  netProfit: number
}

export type Vehicle = {
  id: string
  userId: string
  name: string
  make: string
  model: string
  year: number
  registrationNo: string
  fuelType: FuelType
  ownership: Ownership
  currentOdometer: number
  ratePerKm: number
  baseFare: number
  status: VehicleStatus
  notes: string | null
  createdAt: string
  updatedAt: string
  counts: {
    trips: number
    expenses: number
    maintenance: number
    documents: number
  }
  stats: VehicleStats
}

export type VehicleOption = {
  id: string
  name: string
  registrationNo: string
}

export type Trip = {
  id: string
  userId: string
  vehicleId: string | null
  vehicle: VehicleOption | null
  mode: TripMode
  status: TripStatus
  tripDate: string
  startedAt: string | null
  endedAt: string | null
  customerName: string | null
  customerPhone: string | null
  startLocation: string | null
  endLocation: string | null
  startOdometer: number | null
  endOdometer: number | null
  distanceKm: number
  waitingMinutes: number
  fareAmount: number
  tipAmount: number
  tollAmount: number
  parkingAmount: number
  otherCharges: number
  discount: number
  driverFee: number
  amountReceived: number
  pendingAmount: number
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  hiredDriverName: string | null
  externalVehicle: string | null
  vehicleOwner: string | null
  notes: string | null
  grossAmount: number
  netEarning: number
  createdAt: string
  updatedAt: string
  expenses?: Expense[]
}

export type Expense = {
  id: string
  userId: string
  vehicleId: string | null
  vehicle: VehicleOption | null
  tripId: string | null
  trip: { id: string; customerName: string | null } | null
  category: ExpenseCategory
  expenseDate: string
  amount: number
  litres: number | null
  odometer: number | null
  notes: string | null
  receiptUrl: string | null
  createdAt: string
  updatedAt: string
}

export type MaintenanceRecord = {
  id: string
  userId: string
  vehicleId: string
  vehicle: VehicleOption | null
  expenseId: string | null
  type: MaintenanceType
  description: string
  cost: number
  odometer: number | null
  performedAt: string
  nextDueDate: string | null
  nextDueOdometer: number | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type DocumentRecord = {
  id: string
  userId: string
  vehicleId: string | null
  vehicle: VehicleOption | null
  type: DocumentType
  number: string | null
  fileUrl: string | null
  issuedAt: string | null
  expiresAt: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type Reminder = {
  id: string
  kind: 'document' | 'maintenance' | 'license' | 'payment'
  severity: 'overdue' | 'soon' | 'info'
  title: string
  message: string
  dueDate: string | null
  amount?: number
  link: string
}

export type DashboardVehicle = {
  id: string
  name: string
  registrationNo: string
  currentOdometer: number
  status: VehicleStatus
  trips: number
  distanceKm: number
  netEarnings: number
  expenses: number
  netProfit: number
}

export type DashboardData = {
  range: { from: string; to: string; days: number }
  totals: {
    trips: number
    cancelledTrips: number
    distanceKm: number
    grossEarnings: number
    driverFees: number
    netEarnings: number
    expenses: number
    fuelExpenses: number
    netProfit: number
    pendingPayments: number
    avgEarningPerTrip: number
    activeDays: number
    paidTrips: number
  }
  comparison: {
    netEarnings: number | null
    expenses: number | null
    netProfit: number | null
    trips: number | null
  }
  daily: { date: string; earnings: number; expenses: number; trips: number }[]
  byMode: { mode: TripMode; trips: number; distanceKm: number; netEarnings: number }[]
  byPaymentStatus: { status: PaymentStatus; count: number; amount: number }[]
  byCategory: { category: ExpenseCategory; amount: number }[]
  vehicles: DashboardVehicle[]
  externalWork: { trips: number; distanceKm: number; netEarnings: number }
  recentTrips: Trip[]
  reminders: Reminder[]
}

export type ReportData = {
  range: { from: string; to: string }
  totals: {
    trips: number
    cancelledTrips: number
    distanceKm: number
    grossEarnings: number
    driverFees: number
    netEarnings: number
    expenses: number
    netProfit: number
    pendingPayments: number
    avgTripValue: number
    avgRatePerKm: number
  }
  months: {
    month: string
    trips: number
    distanceKm: number
    earnings: number
    expenses: number
    net: number
  }[]
  daily: { date: string; earnings: number; expenses: number; trips: number }[]
  byMode: {
    mode: TripMode
    trips: number
    distanceKm: number
    grossEarnings: number
    netEarnings: number
  }[]
  byCategory: { category: ExpenseCategory; amount: number }[]
  byPaymentMethod: { method: PaymentMethod; trips: number; amount: number }[]
  byPaymentStatus: { status: PaymentStatus; count: number; amount: number }[]
  byVehicle: {
    id: string | null
    name: string
    registrationNo: string
    trips: number
    distanceKm: number
    earnings: number
    expenses: number
    net: number
  }[]
  topTrips: Trip[]
}

export type TripListResponse = {
  items: Trip[]
  total: number
  page: number
  pageSize: number
}

export type ExpenseListResponse = {
  items: Expense[]
  total: number
  page: number
  pageSize: number
  totalAmount: number
}
