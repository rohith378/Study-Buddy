require('dotenv').config()
require('express-async-errors')
const express = require('express')
const mongoose = require('mongoose')
const app = express()
const { rateLimit } = require('express-rate-limit')
const { tick } = require('./reminders')
const { checkGroq } = require('./ai')
app.disable('x-powered-by')
if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS))
const frontendOrigin = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '')
const allowedOrigins = new Set([frontendOrigin])
// Keep both live addresses working without granting them access to local or preview APIs.
if (process.env.RENDER_EXTERNAL_HOSTNAME === 'study-buddy-iw16.onrender.com') {
  allowedOrigins.add('https://study-ai-buddy01.vercel.app')
  allowedOrigins.add('https://mystudybuddyai.vercel.app')
}
app.use(require('cors')({ origin: [...allowedOrigins] }))
app.use(express.json({ limit: '1mb' }))
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 60000,
    limit: 30,
    message: { message: 'Please wait a minute before trying again.' },
  }),
)
for (const name of ['auth', 'notes', 'qna', 'assistant', 'reminders'])
  app.use('/api/' + name, require('./routes/' + name))
app.get('/api/health', (_, res) => res.json({ status: 'ok' }))
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.code === 'LIMIT_FILE_SIZE')
    return res.status(413).json({ message: 'Select a PDF under 20 MB.' })
  const status = err.publicStatus || err.status || 500
  if (status >= 500) console.error(req.method, req.path, status, err.name)
  res
    .status(status)
    .json({
      message: err.publicStatus
        ? err.message
        : status === 413
          ? 'Document too large.'
          : status === 400
            ? 'Invalid request.'
            : 'Request failed. Please try again.',
    })
})
if (require.main === module) {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET)
    throw Error('Set MONGO_URI and JWT_SECRET in backend/.env')
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
      app.listen(process.env.PORT || 5000, () => console.log('Study Buddy API ready'))
      void checkGroq()
      tick()
      setInterval(tick, 60000).unref()
    })
    .catch(() => {
      console.error('Cannot connect to MongoDB. Check MONGO_URI and database access.')
      process.exit(1)
    })
}
module.exports = app
