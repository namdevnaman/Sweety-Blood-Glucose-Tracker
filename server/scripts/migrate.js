import { applySchema, ensureDatabase } from './db-utils.js'

try {
  const name = await ensureDatabase()
  await applySchema()
  console.log(`Schema applied to "${name}".`)
} catch (error) {
  console.error('Migration failed:', error.message)
  process.exitCode = 1
}
