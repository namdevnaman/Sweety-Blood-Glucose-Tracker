import { readFile } from 'node:fs/promises'
import pg from 'pg'
import { config } from '../src/config.js'

export function quoteIdentifier(value) {
  return `"${value.replaceAll('"', '""')}"`
}

/** Create the target database if it does not exist. */
export async function ensureDatabase(databaseUrl = config.databaseUrl) {
  const url = new URL(databaseUrl)
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ''))

  if (!databaseName || databaseName === 'postgres') return databaseName

  const adminUrl = new URL(databaseUrl)
  adminUrl.pathname = '/postgres'

  const client = new pg.Client({ connectionString: adminUrl.toString() })
  try {
    await client.connect()
  } catch (error) {
    // Neon reserves the "postgres" database name; managed targets already
    // exist, so let the schema run against the database in DATABASE_URL.
    if (error.code === '3D000') return databaseName
    throw error
  }

  try {
    const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      databaseName,
    ])
    if (exists.rowCount === 0) {
      await client.query(`CREATE DATABASE ${quoteIdentifier(databaseName)}`)
      console.log(`Created database "${databaseName}".`)
    }
  } finally {
    await client.end()
  }

  return databaseName
}

export async function applySchema(databaseUrl = config.databaseUrl) {
  const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8')
  const client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  try {
    await client.query(schema)
  } finally {
    await client.end()
  }
}
