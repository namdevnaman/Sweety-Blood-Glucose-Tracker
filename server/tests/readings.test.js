import { after, beforeEach, describe, it } from 'node:test'
import { config } from '../src/config.js'
import { addDays, today } from '../src/dates.js'
import { assert, pool, query, registerUser, resetDatabase } from './helpers.js'

const DATE = '2024-10-15'
const OTHER_DATE = '2024-10-16'

async function addReading(agent, payload) {
  return agent.post('/api/readings').send({ date: DATE, slot: 'after_lunch', value: 142, ...payload })
}

describe('readings', () => {
  beforeEach(resetDatabase)
  after(() => pool.end())

  it('creates a reading and returns it', async () => {
    const { agent } = await registerUser()
    const response = await addReading(agent, { value: 142 })

    assert.equal(response.status, 201)
    assert.equal(response.body.reading.value, 142)
    assert.equal(response.body.reading.slot, 'after_lunch')
    assert.equal(response.body.reading.date, DATE)
  })

  it('requires a value', async () => {
    const { agent } = await registerUser()
    const response = await addReading(agent, { value: '' })
    assert.equal(response.status, 400)
    assert.equal(response.body.error, 'Please enter a glucose value.')
  })

  it('requires a whole number between 40 and 600', async () => {
    const { agent } = await registerUser()
    for (const value of [39, 601, 80.5, 'eighty', 0]) {
      const response = await addReading(agent, { value })
      assert.equal(response.status, 400, `value ${value} should be rejected`)
      assert.equal(response.body.error, 'Value must be between 40 and 600 mg/dl.')
    }
  })

  it('accepts numeric strings and the boundaries', async () => {
    const { agent } = await registerUser()
    assert.equal((await addReading(agent, { value: '40' })).status, 201)
    assert.equal((await addReading(agent, { value: 600, slot: 'morning' })).status, 201)
  })

  it('rejects a future date', async () => {
    const { agent } = await registerUser()
    const tomorrow = addDays(today(config.timezone), 1)
    const response = await addReading(agent, { date: tomorrow })
    assert.equal(response.status, 400)
    assert.equal(response.body.error, 'Date cannot be in the future.')
  })

  it('rejects a duplicate slot on the same day', async () => {
    const { agent } = await registerUser()
    assert.equal((await addReading(agent, { slot: 'after_lunch' })).status, 201)

    const response = await addReading(agent, { slot: 'after_lunch', value: 155 })
    assert.equal(response.status, 409)
    assert.equal(
      response.body.error,
      'You already have an After lunch reading for this date.',
    )
  })

  it('allows only the four daily slots', async () => {
    const { agent } = await registerUser()
    for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      assert.equal((await addReading(agent, { slot })).status, 201)
    }

    const response = await addReading(agent, { slot: 'after_lunch', value: 150 })
    assert.equal(response.status, 409)
    assert.equal(response.body.error, 'You already have an After lunch reading for this date.')
  })

  it('lists readings by date with pagination', async () => {
    const { agent } = await registerUser()
    await addReading(agent, { slot: 'morning', value: 90 })
    await addReading(agent, { slot: 'after_breakfast', value: 120 })
    await addReading(agent, { slot: 'after_lunch', value: 140 })
    await addReading(agent, { date: OTHER_DATE, slot: 'morning', value: 95 })
    await addReading(agent, { date: OTHER_DATE, slot: 'after_dinner', value: 160 })

    const filtered = await agent.get(`/api/readings?date=${DATE}`)
    assert.equal(filtered.status, 200)
    assert.equal(filtered.body.readings.length, 3)
    assert.deepEqual(
      filtered.body.readings.map((reading) => reading.slot),
      ['morning', 'after_breakfast', 'after_lunch'],
    )

    const paged = await agent.get('/api/readings?page=2&limit=2')
    assert.equal(paged.status, 200)
    assert.equal(paged.body.pagination.total, 5)
    assert.equal(paged.body.pagination.totalPages, 3)
    assert.equal(paged.body.readings.length, 2)
  })

  it('updates and deletes a reading', async () => {
    const { agent } = await registerUser()
    const created = await addReading(agent, { value: 142 })
    const id = created.body.reading.id

    const updated = await agent.put(`/api/readings/${id}`).send({ value: 128, slot: 'morning' })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.reading.value, 128)
    assert.equal(updated.body.reading.slot, 'morning')

    const invalid = await agent.put(`/api/readings/${id}`).send({ value: 700 })
    assert.equal(invalid.status, 400)

    assert.equal((await agent.delete(`/api/readings/${id}`)).status, 204)
    assert.equal((await agent.delete(`/api/readings/${id}`)).status, 404)
  })

  it('keeps readings private to their owner', async () => {
    const owner = await registerUser()
    const other = await registerUser()
    const created = await addReading(owner.agent, {})

    const update = await other.agent
      .put(`/api/readings/${created.body.reading.id}`)
      .send({ value: 99 })
    const remove = await other.agent.delete(`/api/readings/${created.body.reading.id}`)
    const list = await other.agent.get('/api/readings')

    assert.equal(update.status, 404)
    assert.equal(remove.status, 404)
    assert.equal(list.body.readings.length, 0)

    const stored = await query('SELECT count(*)::int AS total FROM readings')
    assert.equal(stored.rows[0].total, 1)
  })
})
