const { test } = require('node:test')
const assert = require('node:assert/strict')
const calls = []
let malformed = false
class FakeGroq {
  chat = {
    completions: {
      create: async ({ messages }) => {
        calls.push(messages[1].content)
        const content = JSON.stringify({
          topic: 'CS',
          summary: ['Arrays'],
          quiz: [{ question: 'Length?', options: ['1', '2', '3', '4'], correct: malformed ? 9 : 0 }],
          flashcards: [{ term: 'Array', definition: 'Sequence' }],
        })
        return { choices: [{ message: { content } }] }
      },
    },
  }
}
require.cache[require.resolve('groq-sdk')] = { exports: FakeGroq, loaded: true }
process.env.GROQ_API_KEY = 'offline-test'
const { generate } = require('../ai')
test('generation reads the final section and removes duplicates', async () => {
  const input = 'One. '.repeat(1710) + 'The end'
  const result = await generate(input)
  assert.equal(calls.join(''), input)
  assert.equal(calls.length, 2)
  assert.equal(result.quiz.length, 1)
  assert.equal(result.flashcards.length, 1)
})
test('a malformed generated quiz is rejected', async () => {
  malformed = true
  await assert.rejects(generate('sample'), /incomplete data/)
})
