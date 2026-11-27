import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

export const serverRoot = path.resolve(here, '../..')
export const uploadsDir = path.join(serverRoot, 'uploads')
export const clientDist = path.resolve(serverRoot, '../client/dist')
