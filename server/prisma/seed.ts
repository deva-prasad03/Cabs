import bcrypt from 'bcryptjs'
import {
  ExpenseCategory,
  FuelType,
  MaintenanceType,
  Ownership,
  PaymentMethod,
  PaymentStatus,
  TripMode,
  TripStatus,
} from '../src/generated/prisma/client'
import { prisma } from '../src/lib/prisma'
import { addDays, startOfToday } from '../src/utils/dates'

function random(min: number, max: number) {
  return Math.random() * (max - min) + min
}

function randomInt(min: number, max: number) {
  return Math.floor(random(min, max + 1))
}

function pick<T>(items: T[]): T {
  return items[randomInt(0, items.length - 1)]
}

function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

const customers = [
  'Priya Raman',
  'Rahul Menon',
  'Meera Krishnan',
  'Arjun Prasad',
  'Divya Suresh',
  'Karthik Iyer',
  'Nisha Balaji',
  'Vignesh Kumar',
  'Ananya Rao',
  'Suresh Babu',
]

const places = [
  'T. Nagar',
  'Anna Nagar',
  'Adyar',
  'Velachery',
  'Tambaram',
  'Egmore',
  'Sholinganallur',
  'Guindy',
  'Mylapore',
  'Porur',
  'Koyambedu',
  'Chromepet',
]

const externalVehicles = [
  'Hyundai i20 · TN 10 AB 2210',
  'Honda City · TN 07 CD 8891',
  'Maruti Baleno · TN 09 EF 4412',
  'Kia Seltos · TN 22 GH 9087',
]

const owners = ['Ramesh', 'Kavitha', 'Suresh', 'Lakshmi', 'Prakash']

async function main() {
  const existing = await prisma.user.findFirst()
  if (existing) {
    console.log('A user already exists. Seed skipped.')
    return
  }

  const passwordHash = await bcrypt.hash('deva@1234', 12)
  const user = await prisma.user.create({
    data: {
      name: 'Arun Kumar',
      email: 'deva@gmail.com',
      phone: '+91 98400 12345',
      passwordHash,
      licenseNumber: 'TN0120190004821',
      licenseExpiry: addDays(startOfToday(), 95),
    },
  })

  const swift = await prisma.vehicle.create({
    data: {
      userId: user.id,
      name: 'Swift Dzire',
      make: 'Maruti Suzuki',
      model: 'Dzire VXi',
      year: 2021,
      registrationNo: 'TN09CK4821',
      fuelType: FuelType.PETROL,
      ownership: Ownership.OWNED,
      currentOdometer: 68_420,
      ratePerKm: 18,
      baseFare: 120,
      status: 'ACTIVE',
      notes: 'Primary city car. Serviced every 5,000 km.',
    },
  })

  const innova = await prisma.vehicle.create({
    data: {
      userId: user.id,
      name: 'Innova Crysta',
      make: 'Toyota',
      model: 'Innova Crysta GX',
      year: 2019,
      registrationNo: 'TN22BX7314',
      fuelType: FuelType.DIESEL,
      ownership: Ownership.FINANCED,
      currentOdometer: 142_860,
      ratePerKm: 24,
      baseFare: 220,
      status: 'ACTIVE',
      notes: 'Airport and outstation runs. Monthly EMI on the 5th.',
    },
  })

  const swiftStart = swift.currentOdometer - 5_400
  const innovaStart = innova.currentOdometer - 4_200
  const odometers: Record<string, number> = {
    [swift.id]: swiftStart,
    [innova.id]: innovaStart,
  }

  const today = startOfToday()

  for (let offset = 90; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset)
    const weekend = [0, 6].includes(date.getUTCDay())
    const tripCount = Math.random() < 0.08 ? 0 : randomInt(2, weekend ? 4 : 3)

    for (let index = 0; index < tripCount; index += 1) {
      const roll = Math.random()
      const mode =
        roll < 0.52
          ? TripMode.OWN_VEHICLE_SELF
          : roll < 0.76
            ? TripMode.OWN_VEHICLE_HIRED_DRIVER
            : TripMode.OTHER_VEHICLE_SELF

      const vehicle = Math.random() < 0.62 ? swift : innova
      const distanceKm = round2(random(5, mode === TripMode.OTHER_VEHICLE_SELF ? 55 : 72))
      const customerName = pick(customers)
      const startLocation = pick(places)
      const endLocation = pick(places.filter((place) => place !== startLocation))

      let vehicleId: string | null = vehicle.id
      let externalVehicle: string | null = null
      let vehicleOwner: string | null = null
      let hiredDriverName: string | null = null
      let driverFee = 0
      let startOdometer: number | null = null
      let endOdometer: number | null = null

      if (mode === TripMode.OTHER_VEHICLE_SELF) {
        vehicleId = null
        externalVehicle = pick(externalVehicles)
        vehicleOwner = pick(owners)
      } else {
        startOdometer = odometers[vehicle.id]
        endOdometer = Math.round(startOdometer + distanceKm)
        odometers[vehicle.id] = endOdometer
        if (mode === TripMode.OWN_VEHICLE_HIRED_DRIVER) {
          hiredDriverName = pick(['Murugan', 'Selvam', 'Babu', 'Ravi'])
          driverFee = randomInt(6, 9) * 100
        }
      }

      const rate =
        mode === TripMode.OWN_VEHICLE_SELF
          ? Number(vehicle.ratePerKm)
          : Number(vehicle.ratePerKm) + 3
      const base =
        mode === TripMode.OTHER_VEHICLE_SELF
          ? 300
          : Number(vehicle.baseFare) + randomInt(0, 120)
      const fareAmount = round2(
        mode === TripMode.OTHER_VEHICLE_SELF
          ? 300 + distanceKm * 8 + random(0, 180)
          : base + distanceKm * rate,
      )

      const tollAmount = Math.random() < 0.16 ? randomInt(4, 18) * 10 : 0
      const parkingAmount = Math.random() < 0.12 ? randomInt(2, 8) * 10 : 0
      const tipAmount = Math.random() < 0.22 ? randomInt(2, 10) * 10 : 0
      const otherCharges = Math.random() < 0.05 ? randomInt(5, 15) * 10 : 0
      const discount = Math.random() < 0.05 ? randomInt(2, 10) * 10 : 0
      const waitingMinutes = Math.random() < 0.3 ? randomInt(5, 35) : 0

      const gross = round2(
        fareAmount + tollAmount + parkingAmount + tipAmount + otherCharges - discount,
      )

      const paymentRoll = Math.random()
      const amountReceived =
        paymentRoll < 0.7
          ? gross
          : paymentRoll < 0.9
            ? round2(gross * random(0.35, 0.7))
            : 0
      const pendingAmount = Math.max(0, round2(gross - amountReceived))
      const paymentStatus =
        pendingAmount <= 0
          ? PaymentStatus.PAID
          : amountReceived > 0
            ? PaymentStatus.PARTIAL
            : PaymentStatus.PENDING

      const cancelled = Math.random() < 0.012
      const startHour = 7 + index * 3 + randomInt(0, 2)
      const startedAt = new Date(date.getTime() + startHour * 3_600_000)
      const endedAt = new Date(
        startedAt.getTime() + (distanceKm / 28 + random(0.3, 1.2)) * 3_600_000,
      )

      await prisma.trip.create({
        data: {
          userId: user.id,
          vehicleId,
          mode,
          status: cancelled ? TripStatus.CANCELLED : TripStatus.COMPLETED,
          tripDate: date,
          startedAt,
          endedAt,
          customerName,
          customerPhone: `+91 9${randomInt(100000000, 899999999)}`,
          startLocation,
          endLocation,
          startOdometer,
          endOdometer,
          distanceKm,
          waitingMinutes,
          fareAmount: cancelled ? 0 : fareAmount,
          tipAmount: cancelled ? 0 : tipAmount,
          tollAmount: cancelled ? 0 : tollAmount,
          parkingAmount: cancelled ? 0 : parkingAmount,
          otherCharges: cancelled ? 0 : otherCharges,
          discount: cancelled ? 0 : discount,
          driverFee: cancelled ? 0 : driverFee,
          amountReceived: cancelled ? 0 : amountReceived,
          pendingAmount: cancelled ? 0 : pendingAmount,
          paymentMethod:
            Math.random() < 0.62 ? PaymentMethod.UPI : PaymentMethod.CASH,
          paymentStatus: cancelled ? PaymentStatus.PAID : paymentStatus,
          hiredDriverName,
          externalVehicle,
          vehicleOwner,
          notes:
            mode === TripMode.OTHER_VEHICLE_SELF
              ? `Acting driver for ${vehicleOwner}`
              : mode === TripMode.OWN_VEHICLE_HIRED_DRIVER
                ? `Car sent out with ${hiredDriverName}`
                : null,
        },
      })
    }

    const dayIndex = 90 - offset
    const swiftProgress = dayIndex / 90
    const innovaProgress = dayIndex / 90

    if (offset % 8 === 0) {
      const litres = round2(random(20, 32))
      await prisma.expense.create({
        data: {
          userId: user.id,
          vehicleId: swift.id,
          category: ExpenseCategory.FUEL,
          expenseDate: date,
          amount: round2(litres * 102.5),
          litres,
          odometer: Math.round(swiftStart + swiftProgress * (odometers[swift.id] - swiftStart)),
          notes: 'Petrol · Indian Oil, Anna Nagar',
        },
      })
    }

    if (offset % 13 === 0) {
      const litres = round2(random(30, 45))
      await prisma.expense.create({
        data: {
          userId: user.id,
          vehicleId: innova.id,
          category: ExpenseCategory.FUEL,
          expenseDate: date,
          amount: round2(litres * 90.2),
          litres,
          odometer: Math.round(
            innovaStart + innovaProgress * (odometers[innova.id] - innovaStart),
          ),
          notes: 'Diesel · HP pump, Guindy',
        },
      })
    }

    if (offset % 9 === 0) {
      await prisma.expense.create({
        data: {
          userId: user.id,
          vehicleId: pick([swift.id, innova.id]),
          category: ExpenseCategory.TOLL,
          expenseDate: date,
          amount: randomInt(8, 22) * 10,
          notes: 'Toll · Chennai bypass',
        },
      })
    }

    if (offset % 7 === 0) {
      await prisma.expense.create({
        data: {
          userId: user.id,
          vehicleId: null,
          category: ExpenseCategory.FOOD,
          expenseDate: date,
          amount: randomInt(12, 30) * 10,
          notes: 'Meals during duty',
        },
      })
    }

    if (offset % 11 === 0) {
      await prisma.expense.create({
        data: {
          userId: user.id,
          vehicleId: pick([swift.id, innova.id]),
          category: ExpenseCategory.PARKING,
          expenseDate: date,
          amount: randomInt(3, 9) * 10,
          notes: 'Airport parking',
        },
      })
    }

    if (date.getUTCDate() === 5) {
      await prisma.expense.create({
        data: {
          userId: user.id,
          vehicleId: innova.id,
          category: ExpenseCategory.EMI,
          expenseDate: date,
          amount: 9_800,
          notes: 'Innova monthly EMI',
        },
      })
    }

    if (offset % 10 === 0) {
      await prisma.expense.create({
        data: {
          userId: user.id,
          vehicleId: pick([swift.id, innova.id]),
          category: ExpenseCategory.OTHER,
          expenseDate: date,
          amount: randomInt(15, 60) * 10,
          notes: pick(['Car wash', 'Interior cleaning', 'Phone mount', 'Fastag recharge']),
        },
      })
    }
  }

  await prisma.vehicle.update({
    where: { id: swift.id },
    data: { currentOdometer: odometers[swift.id] },
  })
  await prisma.vehicle.update({
    where: { id: innova.id },
    data: { currentOdometer: odometers[innova.id] },
  })

  const maintenanceSeeds = [
    {
      vehicleId: swift.id,
      type: MaintenanceType.SERVICE,
      description: 'Periodic service · oil, filters and brake check',
      cost: 4_850,
      odometer: odometers[swift.id] - 1_100,
      performedAt: addDays(today, -42),
      nextDueDate: addDays(today, 48),
      nextDueOdometer: odometers[swift.id] + 4_500,
      notes: 'Synthetic oil. Air filter replaced.',
    },
    {
      vehicleId: innova.id,
      type: MaintenanceType.TYRE,
      description: 'Front tyre replacement and wheel alignment',
      cost: 12_400,
      odometer: odometers[innova.id] - 700,
      performedAt: addDays(today, -45),
      nextDueDate: addDays(today, 20),
      nextDueOdometer: odometers[innova.id] + 320,
      notes: 'Two MRF tyres. Alignment done at same garage.',
    },
    {
      vehicleId: swift.id,
      type: MaintenanceType.REPAIR,
      description: 'AC blower motor replacement',
      cost: 3_200,
      odometer: odometers[swift.id] - 2_800,
      performedAt: addDays(today, -68),
      nextDueDate: null,
      nextDueOdometer: null,
      notes: 'Warranty covered half the part cost.',
    },
  ]

  for (const item of maintenanceSeeds) {
    const expense = await prisma.expense.create({
      data: {
        userId: user.id,
        vehicleId: item.vehicleId,
        category:
          item.type === MaintenanceType.REPAIR
            ? ExpenseCategory.REPAIR
            : ExpenseCategory.MAINTENANCE,
        expenseDate: item.performedAt,
        amount: item.cost,
        odometer: item.odometer,
        notes: `Maintenance · ${item.description}`,
      },
    })

    await prisma.maintenanceRecord.create({
      data: {
        userId: user.id,
        vehicleId: item.vehicleId,
        expenseId: expense.id,
        type: item.type,
        description: item.description,
        cost: item.cost,
        odometer: item.odometer,
        performedAt: item.performedAt,
        nextDueDate: item.nextDueDate,
        nextDueOdometer: item.nextDueOdometer,
        notes: item.notes,
      },
    })
  }

  await prisma.document.createMany({
    data: [
      {
        userId: user.id,
        vehicleId: swift.id,
        type: 'RC',
        number: 'TN09CK4821',
        issuedAt: new Date('2021-03-18T00:00:00.000Z'),
        expiresAt: new Date('2036-03-17T00:00:00.000Z'),
        notes: 'Original RC kept in the car.',
      },
      {
        userId: user.id,
        vehicleId: swift.id,
        type: 'INSURANCE',
        number: 'ICICI-4412-8891',
        issuedAt: addDays(today, -347),
        expiresAt: addDays(today, 18),
        notes: 'Comprehensive cover with zero depreciation.',
      },
      {
        userId: user.id,
        vehicleId: swift.id,
        type: 'POLLUTION',
        number: 'PUC-TN09-88213',
        issuedAt: addDays(today, -172),
        expiresAt: addDays(today, 8),
      },
      {
        userId: user.id,
        vehicleId: innova.id,
        type: 'RC',
        number: 'TN22BX7314',
        issuedAt: new Date('2019-07-02T00:00:00.000Z'),
        expiresAt: new Date('2034-07-01T00:00:00.000Z'),
      },
      {
        userId: user.id,
        vehicleId: innova.id,
        type: 'INSURANCE',
        number: 'HDFC-7710-2231',
        issuedAt: addDays(today, -245),
        expiresAt: addDays(today, 120),
      },
      {
        userId: user.id,
        vehicleId: innova.id,
        type: 'PERMIT',
        number: 'TN-PERMIT-2291',
        issuedAt: addDays(today, -325),
        expiresAt: addDays(today, 40),
        notes: 'Tourist permit renewal at RTO.',
      },
      {
        userId: user.id,
        type: 'LICENSE',
        number: 'TN0120190004821',
        issuedAt: new Date('2019-01-14T00:00:00.000Z'),
        expiresAt: addDays(today, 95),
      },
    ],
  })

  console.log('Seed complete.')
  console.log('Sign in with deva@gmail.com / deva@1234')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
