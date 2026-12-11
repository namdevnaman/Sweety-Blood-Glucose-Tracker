import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

// Support both the repo root .env and a server/.env file.
const serverRoot = fileURLToPath(new URL('..', import.meta.url))
dotenv.config({ path: `${serverRoot}/.env` })
dotenv.config({ path: `${serverRoot}/../.env` })

const nodeEnv = process.env.NODE_ENV || 'development'

if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production.')
}

export const config = {
  nodeEnv,
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || 'postgres://localhost:5432/sweety',
  jwtSecret: process.env.JWT_SECRET || 'sweety-local-development-secret',
  cookieName: 'sweety_session',
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
  // Docker on http://localhost runs with NODE_ENV=production, where a Secure
  // cookie would be dropped by the browser. Production HTTPS should leave this unset.
  cookieSecure: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === 'true'
    : nodeEnv === 'production',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
}
