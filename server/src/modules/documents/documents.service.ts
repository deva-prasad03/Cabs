import { DocumentType, Prisma } from '../../generated/prisma/client'
import { prisma } from '../../lib/prisma'
import { ApiError } from '../../middleware/error'
import { parseDateOnly } from '../../utils/dates'
import { serializeDocument } from '../../utils/serialize'

const vehicleSelect = {
  select: { id: true, name: true, registrationNo: true },
} as const

export type DocumentInput = {
  vehicleId?: string | null
  type: DocumentType
  number?: string | null
  fileUrl?: string | null
  issuedAt?: string | null
  expiresAt?: string | null
  notes?: string | null
}

function buildData(input: DocumentInput) {
  return {
    vehicleId: input.vehicleId || null,
    type: input.type,
    number: input.number?.trim() || null,
    fileUrl: input.fileUrl?.trim() || null,
    issuedAt: input.issuedAt ? parseDateOnly(input.issuedAt) : null,
    expiresAt: input.expiresAt ? parseDateOnly(input.expiresAt) : null,
    notes: input.notes?.trim() || null,
  }
}

async function validateVehicle(userId: string, vehicleId?: string | null) {
  if (!vehicleId) return
  const vehicle = await prisma.vehicle.findFirst({ where: { id: vehicleId, userId } })
  if (!vehicle) throw new ApiError(404, 'Vehicle not found')
}

export async function listDocuments(userId: string) {
  const documents = await prisma.document.findMany({
    where: { userId },
    include: { vehicle: vehicleSelect },
    orderBy: [{ expiresAt: 'asc' }, { createdAt: 'desc' }],
  })
  return documents.map(serializeDocument)
}

export async function createDocument(userId: string, input: DocumentInput) {
  await validateVehicle(userId, input.vehicleId)
  const document = await prisma.document.create({
    data: { userId, ...buildData(input) },
    include: { vehicle: vehicleSelect },
  })
  return serializeDocument(document)
}

export async function updateDocument(
  userId: string,
  id: string,
  input: DocumentInput,
) {
  const existing = await prisma.document.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Document not found')
  await validateVehicle(userId, input.vehicleId)

  const document = await prisma.document.update({
    where: { id },
    data: buildData(input),
    include: { vehicle: vehicleSelect },
  })
  return serializeDocument(document)
}

export async function deleteDocument(userId: string, id: string) {
  const existing = await prisma.document.findFirst({ where: { id, userId } })
  if (!existing) throw new ApiError(404, 'Document not found')
  await prisma.document.delete({ where: { id } })
}
