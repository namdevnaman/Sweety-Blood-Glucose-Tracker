import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { config } from './config.js'
import { pool } from './db.js'
import authRoutes from './routes/auth.js'
import readingsRoutes from './routes/readings.js'
import reportsRoutes from './routes/reports.js'

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: config.clientOrigin, credentials: true }))
app.use(express.json({ limit: '16kb' }))
app.use(cookieParser())

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.nodeEnv === 'test',
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
})

app.get('/api/health', async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ status: 'ok' })
})

// Only the credential endpoints are throttled. Session checks run on every page
// load and should not eat into the login attempt budget.
app.use('/api/auth/login', authLimiter)
app.use('/api/auth/register', authLimiter)
app.use('/api/auth', authRoutes)
app.use('/api/readings', readingsRoutes)
app.use('/api/reports', reportsRoutes)

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' })
})

// In production the React build is served by Express, so the whole app runs as
// one process. In development Vite proxies /api to this server instead.
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url))
if (config.nodeEnv === 'production' && fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist, { maxAge: '1y', immutable: true, index: false }))
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next()
    res.sendFile(path.join(clientDist, 'index.html'))
  })
}

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' })
})

app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON.' })
  }

  const status = error.status || 500
  if (status >= 500) console.error(error)

  return res.status(status).json({
    error: status >= 500 ? 'Something went wrong. Please try again.' : error.message,
  })
})
