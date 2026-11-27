import fs from 'node:fs'
import path from 'node:path'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env'
import { clientDist, uploadsDir } from './config/paths'
import { errorHandler, notFound } from './middleware/error'
import authRoutes from './modules/auth/auth.routes'
import dashboardRoutes from './modules/dashboard/dashboard.routes'
import documentRoutes from './modules/documents/documents.routes'
import expenseRoutes from './modules/expenses/expenses.routes'
import maintenanceRoutes from './modules/maintenance/maintenance.routes'
import profileRoutes from './modules/profile/profile.routes'
import reminderRoutes from './modules/reminders/reminders.routes'
import reportRoutes from './modules/reports/reports.routes'
import tripRoutes from './modules/trips/trips.routes'
import uploadRoutes from './modules/uploads/uploads.routes'
import vehicleRoutes from './modules/vehicles/vehicles.routes'

fs.mkdirSync(uploadsDir, { recursive: true })

const app = express()

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)
app.use(
  cors({
    origin: env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim()),
  }),
)
app.use(express.json({ limit: '2mb' }))
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use('/uploads', express.static(uploadsDir, { maxAge: '1d' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/vehicles', vehicleRoutes)
app.use('/api/trips', tripRoutes)
app.use('/api/expenses', expenseRoutes)
app.use('/api/maintenance', maintenanceRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/reminders', reminderRoutes)
app.use('/api/uploads', uploadRoutes)

const clientIndex = path.join(clientDist, 'index.html')
if (env.NODE_ENV === 'production' && fs.existsSync(clientIndex)) {
  app.use(express.static(clientDist, { maxAge: '1h', index: false }))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(clientIndex)
  })
}

app.use(notFound)
app.use(errorHandler)

const server = app.listen(env.PORT, () => {
  console.log(`Cab service API listening on http://localhost:${env.PORT}`)
})

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`)
  server.close(() => process.exit(0))
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
