import { prisma } from '../../lib/prisma'
import { addDays, startOfToday } from '../../utils/dates'
import { num, round2 } from '../../utils/serialize'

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

const DOCUMENT_LABELS: Record<string, string> = {
  RC: 'Registration certificate',
  INSURANCE: 'Insurance',
  LICENSE: 'Driving licence',
  PERMIT: 'Permit',
  POLLUTION: 'Pollution certificate',
  OTHER: 'Document',
}

function severityFor(date: Date, today: Date, soonDays: number): Reminder['severity'] {
  if (date < today) return 'overdue'
  if (date <= addDays(today, soonDays)) return 'soon'
  return 'info'
}

export async function getReminders(userId: string): Promise<Reminder[]> {
  const today = startOfToday()
  const oldPaymentCutoff = addDays(today, -7)

  const [user, documents, maintenance, pendingTrips] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.document.findMany({
      where: { userId, expiresAt: { not: null } },
      include: {
        vehicle: { select: { id: true, name: true, registrationNo: true } },
      },
      orderBy: { expiresAt: 'asc' },
    }),
    prisma.maintenanceRecord.findMany({
      where: {
        userId,
        OR: [
          { nextDueDate: { not: null } },
          { nextDueOdometer: { not: null } },
        ],
      },
      include: {
        vehicle: {
          select: {
            id: true,
            name: true,
            registrationNo: true,
            currentOdometer: true,
          },
        },
      },
      orderBy: { nextDueDate: 'asc' },
    }),
    prisma.trip.findMany({
      where: {
        userId,
        status: 'COMPLETED',
        pendingAmount: { gt: 0 },
        tripDate: { lte: oldPaymentCutoff },
      },
      select: { pendingAmount: true },
    }),
  ])

  const reminders: Reminder[] = []

  if (user?.licenseExpiry) {
    reminders.push({
      id: 'license',
      kind: 'license',
      severity: severityFor(user.licenseExpiry, today, 45),
      title: 'Driving licence',
      message: `Your licence expires on ${user.licenseExpiry.toISOString().slice(0, 10)}.`,
      dueDate: user.licenseExpiry.toISOString(),
      link: '/settings',
    })
  }

  for (const document of documents) {
    if (!document.expiresAt) continue
    const label = DOCUMENT_LABELS[document.type] ?? 'Document'
    const subject = document.vehicle
      ? `${label} · ${document.vehicle.name}`
      : label
    reminders.push({
      id: `document-${document.id}`,
      kind: 'document',
      severity: severityFor(document.expiresAt, today, 30),
      title: subject,
      message:
        document.expiresAt < today
          ? `${label} expired on ${document.expiresAt.toISOString().slice(0, 10)}.`
          : `${label} expires on ${document.expiresAt.toISOString().slice(0, 10)}.`,
      dueDate: document.expiresAt.toISOString(),
      link: '/documents',
    })
  }

  for (const record of maintenance) {
    if (!record.nextDueDate) continue
    reminders.push({
      id: `maintenance-${record.id}`,
      kind: 'maintenance',
      severity: severityFor(record.nextDueDate, today, 30),
      title: `Service due · ${record.vehicle.name}`,
      message:
        record.nextDueDate < today
          ? `${record.description} was due on ${record.nextDueDate.toISOString().slice(0, 10)}.`
          : `${record.description} is due on ${record.nextDueDate.toISOString().slice(0, 10)}.`,
      dueDate: record.nextDueDate.toISOString(),
      link: '/maintenance',
    })
  }

  for (const record of maintenance) {
    if (record.nextDueOdometer == null) continue
    const remaining = record.nextDueOdometer - record.vehicle.currentOdometer
    reminders.push({
      id: `odometer-${record.id}`,
      kind: 'maintenance',
      severity: remaining <= 0 ? 'overdue' : 'soon',
      title: `Service odometer · ${record.vehicle.name}`,
      message:
        remaining <= 0
          ? `${record.description} was due at ${record.nextDueOdometer.toLocaleString('en-IN')} km.`
          : `${record.description} is due in ${remaining.toLocaleString('en-IN')} km.`,
      dueDate: null,
      link: '/maintenance',
    })
  }

  if (pendingTrips.length > 0) {
    const total = round2(
      pendingTrips.reduce((sum, trip) => sum + num(trip.pendingAmount), 0),
    )
    reminders.push({
      id: 'pending-payments',
      kind: 'payment',
      severity: 'soon',
      title: 'Payments to collect',
      message: `${pendingTrips.length} completed trip${pendingTrips.length === 1 ? '' : 's'} still owe you money.`,
      dueDate: null,
      amount: total,
      link: '/trips?paymentStatus=PENDING',
    })
  }

  const rank = { overdue: 0, soon: 1, info: 2 }
  return reminders.sort((a, b) => {
    if (rank[a.severity] !== rank[b.severity]) return rank[a.severity] - rank[b.severity]
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
    return a.title.localeCompare(b.title)
  })
}
