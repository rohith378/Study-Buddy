const { test } = require('node:test')
const assert = require('node:assert/strict')
const { chunks } = require('../ai')
const { settings, next } = require('../reminders')
const input = {
  email: 'student@example.org',
  time: '18:00',
  frequency: 'daily',
  zone: 'Asia/Kolkata',
  enabled: true,
  interval: 3,
}
test('document batches retain all input including the last section', () => {
  for (const text of [
    'x'.repeat(96000),
    'Parts. '.repeat(2100) + 'End',
    'Lesson\n'.repeat(1550) + 'Last',
  ]) {
    const parts = chunks(text)
    assert.equal(parts.join(''), text)
    assert.ok(parts.every((p) => p.length <= 6000))
  }
  assert.throws(() => chunks('a'.repeat(96001)))
  assert.throws(() => chunks('  '))
})
test('check email and schedule parameters', () => {
  for (const bad of [
    { email: 'bad' },
    { time: '25:00' },
    { zone: 'bad-zone' },
    { frequency: 'hourly' },
    { interval: 0 },
  ]) {
    assert.throws(() => settings({ ...input, ...bad }))
  }
})
test('first reminder uses India local time', () => {
  const config = settings(input)
  assert.equal(next(config, new Date('2026-12-16T11:00Z')).toISOString(), '2026-12-16T12:30:00.000Z')
  assert.equal(next(config, new Date('2026-12-16T13:00Z')).toISOString(), '2026-12-17T12:30:00.000Z')
})
test('repeat after delivery and skip missed slots', () => {
  for (const [frequency, date] of Object.entries({
    daily: '2026-12-17',
    weekly: '2026-12-23',
    monthly: '2027-01-16',
    custom: '2026-12-19',
  })) {
    const u = settings({ ...input, frequency })
    u.reminderNext = new Date('2026-12-16T12:30Z')
    assert.equal(next(u, new Date('2026-12-16T12:31Z'), true).toISOString(), date + 'T12:30:00.000Z')
    assert.ok(next(u, new Date('2027-01-18T13:00Z'), true) > new Date('2027-01-18T13:00Z'))
  }
})
test('progress reflects real scores including zero, local streaks and mastered cards', async () => {
  const { metrics } = await import('../../frontend/src/utils/metrics.mjs')
  const now = new Date(2026, 11, 16, 10)
  const data = metrics(
    [
      {
        flashcards: [{}, {}],
        mastered: [1],
        attempts: [
          { at: now, score: 0, total: 2 },
          { at: now, score: 2, total: 2 },
        ],
        reviews: [new Date(2026, 11, 15), new Date(2026, 11, 12)],
      },
    ],
    now,
  )
  assert.equal(data.average, '50%')
  assert.equal(data.streak, 2)
  assert.equal(data.mastered, 1)
  assert.equal(data.week[6].count, 2)
  assert.equal(metrics([]).average, '—')
})
test('protected endpoints reject anonymous requests without external services', async () => {
  const app = require('../server')
  const server = app.listen(0, '127.0.0.1')
  await require('events').once(server, 'listening')
  try {
    for (const path of ['notes', 'reminders/settings']) {
      const r = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path)
      assert.equal(r.status, 401)
    }
  } finally {
    server.close()
  }
})
test('scoring uses the saved answer key and the authenticated user', async (t) => {
  const app = require('../server')
  const Note = require('../models/Note')
  const jwt = require('jsonwebtoken')
  const before = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'temporary-unit-test-secret'
  const id = '123456789012345678901234'
  const filter = { _id: id, user: 'user-one' }
  t.mock.method(Note, 'findOne', async (query) => {
    assert.deepEqual(query, filter)
    return { quiz: [{ correct: 0 }, { correct: 2 }] }
  })
  const update = t.mock.method(Note, 'updateOne', async () => ({ matchedCount: 1 }))
  const server = app.listen(0, '127.0.0.1')
  await require('events').once(server, 'listening')
  try {
    const send = (answers) =>
      fetch('http://127.0.0.1:' + server.address().port + '/api/notes/' + id + '/attempts', {
        method: 'POST',
        headers: {
          authorization: 'Bearer ' + jwt.sign({ id: filter.user }, process.env.JWT_SECRET),
          'content-type': 'application/json',
        },
        body: JSON.stringify({ answers, score: 99 }),
      })
    assert.equal((await send([0])).status, 400)
    const result = await send([0, 1])
    assert.equal((await result.json()).score, 1)
    assert.equal(update.mock.callCount(), 1)
    assert.deepEqual(update.mock.calls[0].arguments[0], filter)
  } finally {
    server.close()
    if (before === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = before
  }
})
