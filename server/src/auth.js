import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { HttpError } from './http.js'

export function createSessionToken(userId) {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: '7d' })
}

export function setSessionCookie(res, token) {
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: config.cookieMaxAgeMs,
    path: '/',
  })
}

export function clearSessionCookie(res) {
  res.clearCookie(config.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    path: '/',
  })
}

export function requireAuth(req, _res, next) {
  const token = req.cookies?.[config.cookieName]
  if (!token) return next(new HttpError(401, 'Please log in to continue.'))

  try {
    const payload = jwt.verify(token, config.jwtSecret)
    req.userId = Number(payload.sub)
    return next()
  } catch {
    return next(new HttpError(401, 'Your session has expired. Please log in again.'))
  }
}
