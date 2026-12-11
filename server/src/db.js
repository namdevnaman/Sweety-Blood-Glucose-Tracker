import pg from 'pg'
import { config } from './config.js'

// Return DATE columns as plain YYYY-MM-DD strings. This keeps every date in the
// API and the database in the same calendar format, with no timezone shifting.
pg.types.setTypeParser(1082, (value) => value)

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
})

export function query(text, params) {
  return pool.query(text, params)
}
