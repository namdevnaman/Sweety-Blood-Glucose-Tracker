import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { clearSessionCookie, createSessionToken, requireAuth, setSessionCookie } from '../auth.js'
import { query } from '../db.js'
import { HttpError, route } from '../http.js'
import { validateLogin, validateRegistration } from '../validation.js'

const router = Router()

const publicUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  createdAt: row.created_at,
})

router.post(
  '/register',
  route(async (req, res) => {
    const { name, email, password } = validateRegistration(req.body)

    const existing = await query('SELECT id FROM users WHERE email = $1', [email])
    if (existing.rowCount > 0) {
      throw new HttpError(409, 'An account with this email already exists.')
    }

    const passwordHash = await bcrypt.hash(password, 10)

    let user
    try {
      const result = await query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
        [name, email, passwordHash],
      )
      user = result.rows[0]
    } catch (error) {
      if (error.code === '23505') {
        throw new HttpError(409, 'An account with this email already exists.')
      }
      throw error
    }

    setSessionCookie(res, createSessionToken(user.id))
    res.status(201).json({ user: publicUser(user) })
  }),
)

router.post(
  '/login',
  route(async (req, res) => {
    const { email, password } = validateLogin(req.body)
    const result = await query(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1',
      [email],
    )
    const user = result.rows[0]

    const passwordMatches = user ? await bcrypt.compare(password, user.password_hash) : false
    if (!user || !passwordMatches) {
      throw new HttpError(401, 'Email or password is incorrect.')
    }

    setSessionCookie(res, createSessionToken(user.id))
    res.json({ user: publicUser(user) })
  }),
)

router.post('/logout', (_req, res) => {
  clearSessionCookie(res)
  res.status(204).end()
})

router.get(
  '/me',
  requireAuth,
  route(async (req, res) => {
    const result = await query('SELECT id, name, email, created_at FROM users WHERE id = $1', [
      req.userId,
    ])
    const user = result.rows[0]
    if (!user) {
      clearSessionCookie(res)
      throw new HttpError(401, 'Please log in to continue.')
    }
    res.json({ user: publicUser(user) })
  }),
)

export default router
