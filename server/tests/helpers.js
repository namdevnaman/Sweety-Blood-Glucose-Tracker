process.env.NODE_ENV = 'test'
process.env.DATABASE_URL =
  process.env.DATABASE_URL || process.env.TEST_DATABASE_URL || 'postgres://localhost:5432/sweety_test'

import assert from 'node:assert/strict'
import supertest from 'supertest'
import { app } from '../src/app.js'
import { query, pool } from '../src/db.js'

export { app, assert, pool, query, supertest }

export async function resetDatabase() {
  await query('TRUNCATE users RESTART IDENTITY CASCADE')
}

let accountNumber = 0

export async function registerUser(overrides = {}) {
  accountNumber += 1
  const agent = supertest.agent(app)
  const payload = {
    name: 'Test Patient',
    email: `patient-${accountNumber}@example.com`,
    password: 'Password123',
    ...overrides,
  }
  const response = await agent.post('/api/auth/register').send(payload)
  return { agent, response, payload }
}

export async function loginUser(email, password) {
  const agent = supertest.agent(app)
  const response = await agent.post('/api/auth/login').send({ email, password })
  return { agent, response }
}
