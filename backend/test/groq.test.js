const { test } = require('node:test')
const assert = require('node:assert/strict')
const seen = []
let denied = false
class FakeClient {
  constructor({ apiKey }) {
    seen.push(apiKey)
  }
  models = {
    list: async () => {
      if (denied) throw Object.assign(new Error('provider-private'), { status: 401 })
      return { data: [{ id: 'test-model' }] }
    },
  }
  chat = {
    completions: {
      create: async () => {
        if (denied) throw Object.assign(new Error('provider-private'), { status: 401 })
        return { choices: [{ message: { content: 'OK' } }] }
      },
    },
  }
}
require.cache[require.resolve('groq-sdk')] = { exports: FakeClient, loaded: true }
const { complete, checkGroq } = require('../ai')
process.env.GROQ_MODEL = 'test-model'
test('dashboard paste formats use the same bare value for startup and chat', async (t) => {
  const log = t.mock.method(console, 'log', () => {})
  for (const input of [
    ' example-key ',
    '"example-key"',
    "GROQ_API_KEY='example-key'",
    'Bearer example-key',
  ]) {
    process.env.GROQ_API_KEY = input
    await checkGroq()
    assert.equal(await complete([]), 'OK')
    assert.deepEqual(seen.splice(0), ['example-key', 'example-key'])
  }
  assert.ok(
    log.mock.calls.every((call) => call.arguments[0].includes('authenticated, configured model listed')),
  )
})
test('missing and malformed keys fail locally without sending a request', async () => {
  for (const key of ['', 'two words', 'GROQ_API_KEY=']) {
    process.env.GROQ_API_KEY = key
    await assert.rejects(complete([]), { publicStatus: 503 })
    assert.equal(seen.length, 0)
  }
})
test('Groq 401 leaves the login session intact and does not leak provider data', async (t) => {
  denied = true
  process.env.GROQ_API_KEY = 'example-key'
  const log = t.mock.method(console, 'error', () => {})
  await checkGroq()
  await assert.rejects(complete([]), (err) => {
    assert.equal(err.publicStatus, 503)
    assert.doesNotMatch(err.message, /provider-private|example-key|backend\/\.env|restart/i)
    return true
  })
  assert.equal(log.mock.calls.length, 2)
  for (const call of log.mock.calls) {
    assert.match(call.arguments.join(' '), /401/)
    assert.doesNotMatch(call.arguments.join(' '), /provider-private|example-key/)
  }
})
