import type { Response } from 'express'

type Column = { key: string; label: string }

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return '""'
  return `"${String(value).replace(/"/g, '""')}"`
}

export function toCsv(rows: Record<string, unknown>[], columns: Column[]): string {
  const header = columns.map((column) => escapeCell(column.label)).join(',')
  const body = rows.map((row) =>
    columns.map((column) => escapeCell(row[column.key])).join(','),
  )
  return [header, ...body].join('\r\n')
}

export function sendCsv(
  res: Response,
  filename: string,
  rows: Record<string, unknown>[],
  columns: Column[],
) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${filename}"`,
  )
  res.send(`\uFEFF${toCsv(rows, columns)}`)
}
