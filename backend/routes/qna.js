const router = require('express').Router()
const { generate, limit, fail } = require('../ai')
router.post('/answers', require('../middleware/auth'), limit, async (req, res) => {
  const { text, type } = req.body
  if (!['2marks', '5marks', '10marks'].includes(type)) fail('Choose 2, 5 or 10 marks.')
  res.json(await generate(text, type, res))
})
module.exports = router
