import { spawnSync } from 'node:child_process'
import { applySchema, ensureDatabase } from './db-utils.js'

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL || 'postgres://localhost:5432/sweety_test'

try {
  await ensureDatabase(testDatabaseUrl)
  await applySchema(testDatabaseUrl)
} catch (error) {
  console.error('Could not prepare the test database:', error.message)
  process.exit(1)
}

const result = spawnSync(
  process.execPath,
  ['--test', '--test-concurrency=1', 'tests'],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: testDatabaseUrl,
    },
  },
)

process.exit(result.status ?? 1)
