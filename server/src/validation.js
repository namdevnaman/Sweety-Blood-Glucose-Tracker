import { config } from './config.js'
import { SLOT_IDS, isYmd, today } from './dates.js'
import { HttpError } from './http.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export function validateRegistration(input = {}) {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  if (!name) throw new HttpError(400, 'Please enter your name.')
  if (name.length < 2 || name.length > 80) {
    throw new HttpError(400, 'Name must be between 2 and 80 characters.')
  }

  const email = normalizeEmail(input.email)
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new HttpError(400, 'Please enter a valid email address.')
  }

  const password = typeof input.password === 'string' ? input.password : ''
  if (password.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters.')
  }
  if (password.length > 72) {
    throw new HttpError(400, 'Password must be 72 characters or fewer.')
  }

  return { name, email, password }
}

export function validateLogin(input = {}) {
  const email = normalizeEmail(input.email)
  const password = typeof input.password === 'string' ? input.password : ''
  if (!email || !password) {
    throw new HttpError(400, 'Please enter your email and password.')
  }
  return { email, password }
}

/**
 * Validate one reading. This function owns the user-facing messages from the
 * assignment brief so the API and the UI can never drift apart.
 */
export function validateReading(input = {}, referenceDate = today(config.timezone)) {
  const date = typeof input.date === 'string' ? input.date.trim() : ''
  if (!date) throw new HttpError(400, 'Please choose a date.')
  if (!isYmd(date)) throw new HttpError(400, 'Please enter a valid date.')
  if (date > referenceDate) throw new HttpError(400, 'Date cannot be in the future.')

  const slot = typeof input.slot === 'string' ? input.slot.trim() : ''
  if (!slot) throw new HttpError(400, 'Please choose a time slot.')
  if (!SLOT_IDS.includes(slot)) throw new HttpError(400, 'Please choose a valid time slot.')

  const rawValue = input.value
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    throw new HttpError(400, 'Please enter a glucose value.')
  }
  if (typeof rawValue !== 'number' && typeof rawValue !== 'string') {
    throw new HttpError(400, 'Value must be between 40 and 600 mg/dl.')
  }

  const value = typeof rawValue === 'string' ? Number(rawValue.trim()) : rawValue
  if (typeof rawValue === 'string' && rawValue.trim() === '') {
    throw new HttpError(400, 'Please enter a glucose value.')
  }
  if (!Number.isInteger(value) || value < 40 || value > 600) {
    throw new HttpError(400, 'Value must be between 40 and 600 mg/dl.')
  }

  return { date, slot, value }
}
