const { DateTime, IANAZone } = require('luxon')
const { Resend } = require('resend')
const User = require('./models/User')
const Note = require('./models/Note')
const { fail } = require('./ai')
function settings(body) {
  const { email, enabled, frequency, time, zone, interval } = body
  if (
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^([^\s@,;<>]+)@([^\s@,;<>]+)\.[^\s@,;<>]+$/.test(email.trim())
  )
    fail('Enter a valid email address.')
  if (
    typeof enabled !== 'boolean' ||
    !['daily', 'weekly', 'monthly', 'custom'].includes(frequency) ||
    typeof time !== 'string' ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    typeof zone !== 'string' ||
    !IANAZone.isValidZone(zone) ||
    !Number.isInteger(interval) ||
    interval < 1 ||
    interval > 365
  )
    fail('Check your schedule and time zone.')
  return {
    reminderEnabled: enabled,
    reminderEmail: email.trim(),
    reminderFrequency: frequency,
    reminderTime: time,
    reminderZone: zone,
    reminderInterval: interval,
  }
}
function next(u, now = new Date(), sent = false) {
  const local = DateTime.fromJSDate(now, { zone: u.reminderZone })
  const [hour, minute] = u.reminderTime.split(':').map(Number)
  let target = local.set({ hour, minute, second: 0, millisecond: 0 })
  const step = {
    daily: { days: 1 },
    weekly: { weeks: 1 },
    monthly: { months: 1 },
    custom: { days: u.reminderInterval },
  }[u.reminderFrequency]
  if (sent) {
    target = DateTime.fromJSDate(u.reminderNext, { zone: u.reminderZone })
    do {
      target = target.plus(step)
    } while (target <= local)
    target = target.set({ hour, minute })
    if (target <= local) target = target.plus(step)
  } else if (target <= local) target = target.plus({ days: 1 })
  return target.toJSDate()
}
function configured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.FRONTEND_URL)
}
async function deliver(u, scheduled = false) {
  if (!configured()) fail('Email is not configured on this server.', 503)
  const to = u.reminderEmail || u.email
  const topics = await Note.find({ user: u._id })
    .sort('-createdAt')
    .limit(5)
    .select('topic quiz flashcards')
  const text = [
    'Time to review your notes',
    '',
    ...topics.map(
      (n) => n.topic + ' — ' + n.quiz.length + ' questions, ' + n.flashcards.length + ' cards',
    ),
    '',
    'Open Study Buddy ' + process.env.FRONTEND_URL,
    'Manage reminders ' + process.env.FRONTEND_URL + '/reminders',
  ].join('\n')
  const options = scheduled
    ? { idempotencyKey: 'review-' + u._id + '-' + u.reminderNext.getTime() }
    : undefined
  const result = await new Resend(process.env.RESEND_API_KEY).emails.send(
    { from: process.env.EMAIL_FROM, to, subject: 'Study Buddy · Your review', text },
    options,
  )
  if (result.error) fail('Email delivery failed. Check the sender configuration.', 502)
  return to
}
let running = false
async function tick() {
  if (!configured() || running) return
  running = true
  try {
    for (let i = 0; i < 50; i++) {
      const now = new Date()
      const u = await User.findOneAndUpdate(
        {
          reminderEnabled: true,
          reminderNext: { $lte: now },
          $or: [{ reminderLock: null }, { reminderLock: { $lt: now } }],
        },
        { $set: { reminderLock: new Date(+now + 300000) } },
        { new: true, sort: { reminderNext: 1 } },
      )
      if (!u) break
      try {
        await deliver(u, true)
        await User.updateOne(
          { _id: u._id, reminderLock: u.reminderLock },
          {
            $set: {
              reminderNext: next(u, new Date(), true),
              reminderLast: new Date(),
              reminderLock: null,
            },
          },
        )
      } catch {
        console.warn('Reminder delayed. Retrying after lease expiry.')
      }
    }
  } catch {
    console.error('Reminder queue unavailable.')
  } finally {
    running = false
  }
}
module.exports = { next, settings, deliver, tick, configured }
