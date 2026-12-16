const router = require('express').Router()
const jwt = require('jsonwebtoken')
const User = require('../models/User')

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })

router.use((req, res, next) => {
  const { email, password, name } = req.body || {}
  if (
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(email.trim()) ||
    typeof password !== 'string' ||
    !password
  )
    return res.status(400).json({ message: 'Enter your email and password.' })
  if (
    req.path === '/register' &&
    (typeof name !== 'string' ||
      !name.trim() ||
      name.length > 80 ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72)
  )
    return res
      .status(400)
      .json({ message: 'Use a name up to 80 characters and a password of 8 to 72 bytes.' })
  req.body.email = email.trim().toLowerCase()
  next()
})
// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' })
    const exists = await User.findOne({ email })
    if (exists) return res.status(400).json({ message: 'Email already in use' })
    const user = await User.create({ name, email, password })
    res
      .status(201)
      .json({ token: sign(user._id), user: { id: user._id, name: user.name, email: user.email } })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: 'Invalid email or password' })
    res.json({ token: sign(user._id), user: { id: user._id, name: user.name, email: user.email } })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
