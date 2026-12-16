const router = require('express').Router()
const { complete, limit } = require('../ai')
const auth = require('../middleware/auth')
const Note = require('../models/Note')

router.post('/ask', auth, limit, async (req, res) => {
  const { question, history = [] } = req.body
  if (
    typeof question !== 'string' ||
    !question.trim() ||
    question.length > 3000 ||
    !Array.isArray(history)
  )
    return res.status(400).json({ message: 'Question is required' })

  // Fetch user's latest notes for context
  const notes = await Note.find({ user: req.user.id })
    .sort('-createdAt')
    .limit(5)
    .select('topic subject summary flashcards quiz')

  const notesContext =
    notes.length > 0
      ? notes
          .map(
            (n) =>
              `Topic: ${n.topic} (${n.subject})\n` +
              `Key points: ${n.summary?.slice(0, 3).join('. ')}\n` +
              `Flashcard terms: ${n.flashcards
                ?.slice(0, 5)
                .map((f) => f.term)
                .join(', ')}`,
          )
          .join('\n\n')
      : 'No notes uploaded yet.'

  const systemPrompt = `You are Study Buddy AI, a helpful and friendly study assistant for engineering students.

You have access to the student's uploaded notes:
${notesContext}

Guidelines:
- Answer clearly and concisely (3-6 sentences for most questions)
- If the question relates to their notes, use that context
- For general study questions, give accurate educational answers
- Be encouraging and supportive
- If asked for a quiz question, give one MCQ with 4 options and the answer
- Use simple language suitable for students
- Never make up facts`

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history
      .slice(-6)
      .filter((m) => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string')
      .map(({ role, content }) => ({ role, content: content.slice(0, 3000) })),
    { role: 'user', content: question },
  ]

  res.json({ answer: await complete(messages) })
})
module.exports = router
