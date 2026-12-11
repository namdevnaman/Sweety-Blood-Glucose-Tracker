import { after, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { app, assert, loginUser, pool, query, registerUser, resetDatabase, supertest } from './helpers.js'

describe('authentication', () => {
  beforeEach(resetDatabase)
  after(() => pool.end())

  it('registers a user, hashes the password and starts a session', async () => {
    const { agent, response, payload } = await registerUser()

    assert.equal(response.status, 201)
    assert.equal(response.body.user.email, payload.email)
    assert.equal(response.body.user.password, undefined)

    const stored = await query('SELECT password_hash FROM users WHERE email = $1', [payload.email])
    assert.notEqual(stored.rows[0].password_hash, payload.password)
    assert.equal(await bcrypt.compare(payload.password, stored.rows[0].password_hash), true)

    const me = await agent.get('/api/auth/me')
    assert.equal(me.status, 200)
    assert.equal(me.body.user.name, 'Test Patient')
  })

  it('rejects a duplicate email address', async () => {
    await registerUser({ email: 'same@example.com' })
    const { response } = await registerUser({ email: 'same@example.com' })

    assert.equal(response.status, 409)
    assert.equal(response.body.error, 'An account with this email already exists.')
  })

  it('rejects invalid registration input', async () => {
    const { response } = await registerUser({ password: 'short' })
    assert.equal(response.status, 400)
    assert.equal(response.body.error, 'Password must be at least 8 characters.')

    const { response: emailResponse } = await registerUser({ email: 'not-an-email' })
    assert.equal(emailResponse.status, 400)
    assert.equal(emailResponse.body.error, 'Please enter a valid email address.')
  })

  it('logs in with the right password and rejects the wrong one', async () => {
    const { payload } = await registerUser({ email: 'login@example.com' })

    const wrong = await loginUser('login@example.com', 'WrongPassword')
    assert.equal(wrong.response.status, 401)
    assert.equal(wrong.response.body.error, 'Email or password is incorrect.')

    const right = await loginUser('LOGIN@example.com', payload.password)
    assert.equal(right.response.status, 200)

    const me = await right.agent.get('/api/auth/me')
    assert.equal(me.status, 200)
    assert.equal(me.body.user.email, 'login@example.com')
  })

  it('clears the session on logout', async () => {
    const { agent } = await registerUser()
    assert.equal((await agent.post('/api/auth/logout')).status, 204)
    assert.equal((await agent.get('/api/auth/me')).status, 401)
  })

  it('protects private routes', async () => {
    const response = await supertest(app).get('/api/readings')
    assert.equal(response.status, 401)
    assert.equal(response.body.error, 'Please log in to continue.')
  })
})
