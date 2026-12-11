import { Router } from 'express'
import { requireAuth } from '../auth.js'
import { config } from '../config.js'
import { query } from '../db.js'
import { buildReportRange, isYmd, today } from '../dates.js'
import { HttpError, route } from '../http.js'
import { summarize } from '../reports.js'

const router = Router()
router.use(requireAuth)

const REPORT_TYPES = new Set(['daily', 'month-to-date', 'monthly'])

router.get(
  '/:type',
  route(async (req, res) => {
    const type = req.params.type
    if (!REPORT_TYPES.has(type)) {
      throw new HttpError(400, 'Unknown report type.')
    }

    const date = req.query.date ?? today(config.timezone)
    if (!isYmd(date)) throw new HttpError(400, 'Please enter a valid date.')

    const range = buildReportRange(type, date)
    const result = await query(
      `SELECT id, reading_date, slot, value
       FROM readings
       WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
       ORDER BY reading_date ASC,
         CASE slot
           WHEN 'morning' THEN 1
           WHEN 'after_breakfast' THEN 2
           WHEN 'after_lunch' THEN 3
           WHEN 'after_dinner' THEN 4
         END`,
      [req.userId, range.from, range.to],
    )

    const readings = result.rows.map((row) => ({
      id: row.id,
      date: row.reading_date,
      slot: row.slot,
      value: row.value,
    }))

    res.json({
      report: {
        type,
        date,
        from: range.from,
        to: range.to,
        label: range.label,
        stats: summarize(readings),
        readings,
      },
    })
  }),
)

export default router
