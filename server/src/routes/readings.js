import { Router } from 'express'
import { requireAuth } from '../auth.js'
import { query } from '../db.js'
import { isYmd, SLOT_LABELS } from '../dates.js'
import { HttpError, route } from '../http.js'
import { validateReading } from '../validation.js'

const router = Router()
router.use(requireAuth)

const SELECT_READING = `SELECT id, reading_date, slot, value, created_at, updated_at
  FROM readings`

const toReading = (row) => ({
  id: row.id,
  date: row.reading_date,
  slot: row.slot,
  value: row.value,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

function parsePositiveInteger(value, fallback, field) {
  if (value === undefined) return fallback
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1) {
    throw new HttpError(400, `${field} must be a positive number.`)
  }
  return number
}

function duplicateMessage(slot) {
  const label = SLOT_LABELS[slot]
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a'
  return `You already have ${article} ${label} reading for this date.`
}

router.get(
  '/',
  route(async (req, res) => {
    const page = parsePositiveInteger(req.query.page, 1, 'Page')
    const limit = Math.min(parsePositiveInteger(req.query.limit, 50, 'Limit'), 100)

    const conditions = ['user_id = $1']
    const params = [req.userId]

    if (req.query.date !== undefined) {
      if (!isYmd(req.query.date)) throw new HttpError(400, 'Please enter a valid date.')
      params.push(req.query.date)
      conditions.push(`reading_date = $${params.length}`)
    }

    const where = conditions.join(' AND ')

    const countResult = await query(
      `SELECT count(*)::int AS total FROM readings WHERE ${where}`,
      params,
    )
    const total = countResult.rows[0].total
    const offset = (page - 1) * limit

    const readingsResult = await query(
      `${SELECT_READING}
       WHERE ${where}
       ORDER BY reading_date DESC,
         CASE slot
           WHEN 'morning' THEN 1
           WHEN 'after_breakfast' THEN 2
           WHEN 'after_lunch' THEN 3
           WHEN 'after_dinner' THEN 4
         END
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )

    res.json({
      readings: readingsResult.rows.map(toReading),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    })
  }),
)

router.post(
  '/',
  route(async (req, res) => {
    const reading = validateReading(req.body)

    const existing = await query(
      'SELECT id FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3',
      [req.userId, reading.date, reading.slot],
    )
    if (existing.rowCount > 0) throw new HttpError(409, duplicateMessage(reading.slot))

    const countResult = await query(
      'SELECT count(*)::int AS total FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.userId, reading.date],
    )
    if (countResult.rows[0].total >= 4) {
      throw new HttpError(409, 'You can add only 4 readings per day.')
    }

    let row
    try {
      const result = await query(
        `INSERT INTO readings (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         RETURNING id, reading_date, slot, value, created_at, updated_at`,
        [req.userId, reading.date, reading.slot, reading.value],
      )
      row = result.rows[0]
    } catch (error) {
      if (error.code === '23505') throw new HttpError(409, duplicateMessage(reading.slot))
      throw error
    }

    res.status(201).json({ reading: toReading(row) })
  }),
)

router.put(
  '/:id',
  route(async (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Reading not found.')

    const existingResult = await query(
      `${SELECT_READING} WHERE id = $1 AND user_id = $2`,
      [id, req.userId],
    )
    const existing = existingResult.rows[0]
    if (!existing) throw new HttpError(404, 'Reading not found.')

    const merged = {
      date: req.body?.date ?? existing.reading_date,
      slot: req.body?.slot ?? existing.slot,
      value: req.body?.value ?? existing.value,
    }
    const reading = validateReading(merged)

    if (reading.date !== existing.reading_date || reading.slot !== existing.slot) {
      const duplicate = await query(
        `SELECT id FROM readings
         WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> $4`,
        [req.userId, reading.date, reading.slot, id],
      )
      if (duplicate.rowCount > 0) throw new HttpError(409, duplicateMessage(reading.slot))

      if (reading.date !== existing.reading_date) {
        const countResult = await query(
          'SELECT count(*)::int AS total FROM readings WHERE user_id = $1 AND reading_date = $2',
          [req.userId, reading.date],
        )
        if (countResult.rows[0].total >= 4) {
          throw new HttpError(409, 'You can add only 4 readings per day.')
        }
      }
    }

    let row
    try {
      const result = await query(
        `UPDATE readings
         SET reading_date = $1, slot = $2, value = $3, updated_at = now()
         WHERE id = $4 AND user_id = $5
         RETURNING id, reading_date, slot, value, created_at, updated_at`,
        [reading.date, reading.slot, reading.value, id, req.userId],
      )
      row = result.rows[0]
    } catch (error) {
      if (error.code === '23505') throw new HttpError(409, duplicateMessage(reading.slot))
      throw error
    }

    res.json({ reading: toReading(row) })
  }),
)

router.delete(
  '/:id',
  route(async (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'Reading not found.')

    const result = await query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
      id,
      req.userId,
    ])
    if (result.rowCount === 0) throw new HttpError(404, 'Reading not found.')

    res.status(204).end()
  }),
)

export default router
