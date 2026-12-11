import bcrypt from 'bcryptjs'
import { query, pool } from '../src/db.js'
import { addDays, today } from '../src/dates.js'
import { config } from '../src/config.js'
import { applySchema } from './db-utils.js'

const DEMO_EMAIL = 'demo@sweety.app'
const DEMO_PASSWORD = 'Sweety123!'
const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']

// Containers run the seed on every boot. The flag keeps an existing demo journal
// intact instead of resetting it on each cold start.
const seedOnlyIfEmpty = process.argv.includes('--if-empty')

// A small deterministic generator keeps the demo data stable across runs.
function mulberry32(seed) {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function readingValue(slot, random, dayIndex) {
  const trend = Math.round(6 * Math.sin(dayIndex / 7))
  const ranges = {
    morning: [84, 116],
    after_breakfast: [118, 166],
    after_lunch: [116, 176],
    after_dinner: [122, 190],
  }
  const [min, max] = ranges[slot]
  let value = min + Math.round(random() * (max - min)) + trend

  const roll = random()
  if (roll < 0.03) value = 62 + Math.round(random() * 8)
  else if (roll < 0.08) value = 196 + Math.round(random() * 34)

  return Math.min(240, Math.max(55, value))
}

async function seed() {
  await applySchema()

  if (seedOnlyIfEmpty) {
    const existing = await query(
      `SELECT 1 FROM users u JOIN readings r ON r.user_id = u.id WHERE u.email = $1 LIMIT 1`,
      [DEMO_EMAIL],
    )
    if (existing.rowCount > 0) {
      console.log('Demo readings already present; skipped the seed.')
      return
    }
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
  const userResult = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ['Demo Patient', DEMO_EMAIL, passwordHash],
  )
  const userId = userResult.rows[0].id

  await query('DELETE FROM readings WHERE user_id = $1', [userId])

  const random = mulberry32(20261015)
  const todayDate = today(config.timezone)
  let inserted = 0

  for (let offset = 80; offset >= 0; offset -= 1) {
    const date = addDays(todayDate, -offset)
    const dayIndex = 80 - offset

    // Leave a few days incomplete, as a real journal would be.
    if (offset > 0 && random() < 0.08) continue

    const wanted = offset === 0 ? 2 : 2 + Math.floor(random() * 3)
    const slots = SLOTS.slice(0, wanted)

    for (const slot of slots) {
      if (offset > 0 && random() < 0.06) continue
      const value = readingValue(slot, random, dayIndex)
      await query(
        `INSERT INTO readings (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
        [userId, date, slot, value],
      )
      inserted += 1
    }
  }

  console.log(`Seeded ${inserted} readings for the demo account.`)
  console.log(`  Email:    ${DEMO_EMAIL}`)
  console.log(`  Password: ${DEMO_PASSWORD}`)
}

try {
  await seed()
} catch (error) {
  console.error('Seeding failed:', error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
