import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dueIndices, coverDesign, shelfItems } from '../src/utils/library.mjs'
import { metrics } from '../src/utils/metrics.mjs'

const notes = [
  { _id: '1', topic: 'Operating Systems', createdAt: '2026-01-03' },
  { _id: '2', topic: 'Computer Networks', createdAt: '2026-01-02' },
  { _id: '3', topic: 'Relational Databases', createdAt: '2026-01-01' },
]
test('each cover follows its topic across screens', () => {
  const colors = notes.map((note) => coverDesign(note).color)
  assert.deepEqual(colors, ['coral', 'blue', 'gold'])
  assert.equal(coverDesign({ ...notes[2], subject: 'Computer Science' }).label, 'DBMS')
})
test('saved and recent filter by ID, skip deleted topics and keep the original order intact', () => {
  const shelf = { saved: ['3', 'missing', '2'], recent: ['3', '1', 'missing'] }
  const ids = (tab, order) => shelfItems(notes, tab, order, shelf).map((n) => n._id)
  assert.deepEqual(ids('saved'), ['2', '3'])
  assert.deepEqual(ids('recent'), ['3', '1'])
  assert.deepEqual(ids('all', 'title'), ['2', '1', '3'])
  assert.deepEqual(ids('all', 'oldest'), ['3', '2', '1'])
  assert.deepEqual(ids('all'), ['1', '2', '3'])
})
test('only new and due cards enter a review session, preserving the original card index', () => {
  const now = Date.parse('2026-01-01T13:00:00Z')
  const note = {
    flashcards: [{}, {}, {}, {}],
    nextReview: {
      0: new Date(now + 1000).toISOString(),
      2: new Date(now),
      3: new Date(now - 1000),
    },
  }
  assert.deepEqual(dueIndices(note, now), [1, 2, 3])
  assert.deepEqual(dueIndices(note, now + 1000), [0, 1, 2, 3])
})
test('12-week activity starts on Monday and separates future dates from inactive days', () => {
  const now = new Date(2026, 11, 21, 14)
  const result = metrics(
    [{ reviews: [now, now], flashcards: [], attempts: [{ score: 1, total: 2, at: now }] }],
    now,
  )
  assert.equal(result.activity.length, 84)
  assert.equal(new Date(result.activity[0].date).getDay(), 1)
  assert.equal(result.activity[77].count, 3)
  assert.equal(result.activity.filter((d) => d.future).length, 6)
  assert.equal(result.activity[77].future, false)
})
