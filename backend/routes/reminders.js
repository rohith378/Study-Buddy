const router = require('express').Router()
const User = require('../models/User')
const { next, settings, deliver, configured } = require('../reminders')
const { fail } = require('../ai')
const { rateLimit } = require('express-rate-limit')
router.use(require('../middleware/auth'))
function view(u) {
  if (!u) fail('Account not found.', 404)
  return {
    email: u.reminderEmail || u.email,
    enabled: !!(u.reminderEnabled && u.reminderNext),
    frequency: u.reminderFrequency || 'daily',
    time: u.reminderTime || '18:00',
    zone: u.reminderZone || 'Asia/Kolkata',
    interval: u.reminderInterval || 3,
    next: u.reminderNext,
    last: u.reminderLast,
    available: configured(),
  }
}
router.get('/settings', async (req, res) => res.json(view(await User.findById(req.user.id))))
router.post('/settings', async (req, res) => {
  const data = settings(req.body)
  if (data.reminderEnabled && !configured()) fail('Email is not configured yet.', 503)
  data.reminderNext = data.reminderEnabled ? next(data) : null
  data.reminderLock = null
  res.json(view(await User.findByIdAndUpdate(req.user.id, data, { new: true })))
})
router.post(
  '/send-test',
  rateLimit({
    windowMs: 3600000,
    limit: 5,
    keyGenerator: (req) => req.user.id,
    message: { message: 'Please try again in an hour.' },
  }),
  async (req, res) => {
    const u = await User.findById(req.user.id)
    if (!u || req.body.email !== view(u).email) fail('Save your email address first.')
    const recipient = await deliver(u)
    res.json({ message: 'Email accepted for delivery to ' + recipient })
  },
)
module.exports = router
