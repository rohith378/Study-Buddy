const router = require('express').Router()
const multer = require('multer')
const Note = require('../models/Note')
const { generate, limit, fail } = require('../ai')
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } })
async function extract(buffer) {
  const { PDFParse } = require('pdf-parse')
  const parser = new PDFParse({ data: buffer })
  try {
    return (await parser.getText({ pageJoiner: '' })).text.trim()
  } catch {
    fail('Cannot read the PDF. Try an unlocked text PDF or paste the text.')
  } finally {
    await parser.destroy()
  }
}
router.use(require('../middleware/auth'))
router.param('id', (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid topic ID.' })
  req.filter = { _id: id, user: req.user.id }
  next()
})
async function create(req, res) {
  const { subject = 'General', text } = req.body
  if (typeof subject !== 'string' || subject.length > 100) fail('Invalid subject.')
  const content = await generate(text, null, res)
  const note = await Note.create({ ...content, subject, user: req.user.id, rawText: text })
  res.status(201).json(note)
}
router.post('/generate', limit, create)
router.post('/upload-pdf', limit, upload.single('pdf'), async (req, res) => {
  if (!req.file || req.file.buffer.subarray(0, 5).toString() !== '%PDF-') fail('Select a PDF.')
  req.body.text = await extract(req.file.buffer)
  if (req.body.text.length < 30) fail('Too little readable text. Try pasting the text.')
  await create(req, res)
})
router.get('/', async (req, res) =>
  res.json(await Note.find({ user: req.user.id }).sort('-createdAt').select('-rawText')),
)
router.get('/:id', async (req, res) => {
  const note = await Note.findOne(req.filter)
  if (!note) fail('Topic not found.', 404)
  res.json(note)
})
router.delete('/:id', async (req, res) => {
  if (!(await Note.findOneAndDelete(req.filter))) fail('Topic not found.', 404)
  res.json({ message: 'Deleted' })
})
router.post('/:id/attempts', async (req, res) => {
  const note = await Note.findOne(req.filter)
  if (!note) fail('Topic not found.', 404)
  const { answers } = req.body
  if (
    !Array.isArray(answers) ||
    !answers.length ||
    answers.length !== note.quiz.length ||
    answers.some((a) => ![0, 1, 2, 3].includes(a))
  )
    fail('Answer every question.')
  const score = answers.filter((a, i) => a === note.quiz[i].correct).length
  const attempt = { score, total: answers.length, at: new Date() }
  await Note.updateOne(req.filter, { $push: { attempts: { $each: [attempt], $slice: -100 } } })
  res.json(attempt)
})
router.put('/:id/cards', async (req, res) => {
  const { index, mastered } = req.body
  if (!Number.isInteger(index) || index < 0 || typeof mastered !== 'boolean') fail('Invalid review.')
  const result = await Note.updateOne(
    { ...req.filter, ['flashcards.' + index]: { $exists: true } },
    {
      [mastered ? '$addToSet' : '$pull']: { mastered: index },
      $push: { reviews: { $each: [new Date()], $slice: -365 } },
      $set: { ['nextReview.' + index]: new Date(Date.now() + (mastered ? 7 : 1) * 86400000) },
    },
  )
  if (!result.matchedCount) fail('Card not found.', 404)
  res.json({ index, mastered })
})
module.exports = router
module.exports.extract = extract
