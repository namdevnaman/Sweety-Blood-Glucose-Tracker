import { after, beforeEach, describe, it } from 'node:test'
import { assert, pool, registerUser, resetDatabase } from './helpers.js'

const DATE = '2024-10-15'

async function add(agent, date, slot, value) {
  const response = await agent.post('/api/readings').send({ date, slot, value })
  assert.equal(response.status, 201, `could not seed ${date} ${slot}`)
}

async function getReport(agent, type, date = DATE) {
  return agent.get(`/api/reports/${type}?date=${date}`)
}

describe('reports', () => {
  beforeEach(resetDatabase)
  after(() => pool.end())

  it('computes the daily report and lists its readings', async () => {
    const { agent } = await registerUser()
    await add(agent, DATE, 'morning', 90)
    await add(agent, DATE, 'after_lunch', 140)
    await add(agent, DATE, 'after_dinner', 160)
    await add(agent, '2024-10-14', 'morning', 100) // outside the selected day

    const response = await getReport(agent, 'daily')
    assert.equal(response.status, 200)
    assert.equal(response.body.report.label, '15 Oct 2024')
    assert.deepEqual(response.body.report.stats, {
      highest: 160,
      lowest: 90,
      average: 130,
      count: 3,
    })
    assert.deepEqual(
      response.body.report.readings.map((reading) => reading.slot),
      ['morning', 'after_lunch', 'after_dinner'],
    )
  })

  it('computes month-to-date from the first of the month', async () => {
    const { agent } = await registerUser()
    await add(agent, '2024-09-30', 'after_lunch', 200)
    await add(agent, '2024-10-01', 'morning', 100)
    await add(agent, DATE, 'after_lunch', 150)

    const response = await getReport(agent, 'month-to-date')
    assert.equal(response.status, 200)
    assert.equal(response.body.report.label, '1 Oct – 15 Oct 2024')
    assert.deepEqual(response.body.report.stats, {
      highest: 150,
      lowest: 100,
      average: 125,
      count: 2,
    })
  })

  it('computes the whole previous month', async () => {
    const { agent } = await registerUser()
    await add(agent, '2024-09-01', 'morning', 85)
    await add(agent, '2024-09-30', 'after_dinner', 180)
    await add(agent, '2024-08-31', 'morning', 300)
    await add(agent, DATE, 'after_lunch', 120)

    const response = await getReport(agent, 'monthly')
    assert.equal(response.status, 200)
    assert.equal(response.body.report.label, '1 Sep – 30 Sep 2024')
    assert.equal(response.body.report.from, '2024-09-01')
    assert.equal(response.body.report.to, '2024-09-30')
    assert.deepEqual(response.body.report.stats, {
      highest: 180,
      lowest: 85,
      average: 132.5,
      count: 2,
    })
  })

  it('rounds the average to one decimal place', async () => {
    const { agent } = await registerUser()
    await add(agent, DATE, 'morning', 100)
    await add(agent, DATE, 'after_breakfast', 100)
    await add(agent, DATE, 'after_lunch', 101)

    const response = await getReport(agent, 'daily')
    assert.equal(response.body.report.stats.average, 100.3)
  })

  it('returns a friendly empty report', async () => {
    const { agent } = await registerUser()
    const response = await getReport(agent, 'daily')

    assert.equal(response.status, 200)
    assert.deepEqual(response.body.report.stats, {
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    })
    assert.deepEqual(response.body.report.readings, [])
  })

  it('rejects unknown report types and invalid dates', async () => {
    const { agent } = await registerUser()
    const badType = await getReport(agent, 'weekly')
    const badDate = await getReport(agent, 'daily', '15-10-2024')

    assert.equal(badType.status, 400)
    assert.equal(badDate.status, 400)
    assert.equal(badDate.body.error, 'Please enter a valid date.')
  })
})
