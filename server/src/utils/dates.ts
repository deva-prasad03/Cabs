export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`)
}

export function formatDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10)
}

export function startOfToday(): Date {
  const now = new Date()
  return new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
  )
}

export function startOfMonth(): Date {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))
}

export function addDays(value: Date, days: number): Date {
  const next = new Date(value)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

export function resolveRange(from?: string, to?: string, defaultFrom?: Date) {
  const end = to ? parseDateOnly(to) : startOfToday()
  const start = from ? parseDateOnly(from) : (defaultFrom ?? addDays(end, -29))
  return { from: start, to: end }
}

export function eachDate(from: Date, to: Date): string[] {
  const dates: string[] = []
  const cursor = new Date(from)
  while (cursor <= to) {
    dates.push(formatDateOnly(cursor))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return dates
}
