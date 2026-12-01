const express = require('express')
const { requireAuth } = require('../middlewares/auth.middleware')
const { getTaraCapabilities, generateChat, transcribeAudio, generateStudyMaterial, audioExtensions } = require('../services/tara.service')

const router = express.Router()
const smallBody = express.json({ limit: '96kb' })
const attachmentBody = express.json({ limit: '14mb' })
const scheduleFiles = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
const quotas = new Map()

router.get('/providers', (_req, res) => res.json(getTaraCapabilities()))

router.use((_req, res, next) => {
  if (!getTaraCapabilities().providers.length) return res.status(503).json({ message: 'Tara is not configured on this server.' })
  next()
})
router.use(requireAuth)
router.use((req, res, next) => {
  if (!req.auth?.sub) return res.status(401).json({ message: 'Sign in to use Tara.' })
  if (!req.auth.ageBand) return res.status(428).json({ message: 'Sign in again to confirm your date of birth.' })
  if (getTaraCapabilities().minimumAge === 18 && req.auth.ageBand !== 'adult') {
    return res.status(403).json({ message: 'Tara online is available to adult testers in this preview.' })
  }
  if (req.auth.ageBand === '13-15' && (req.path === '/chat' || req.path === '/transcribe')) {
    return res.status(403).json({ message: 'Tara chat and dictation are available from age 16.' })
  }
  const now = Date.now()
  for (const [id, quota] of quotas) {
    if (!quota.active && quota.reset <= now) quotas.delete(id)
  }
  const id = req.auth.sub
  const quota = quotas.get(id) ?? { count: 0, active: 0, reset: now + 3600_000 }
  const limit = req.auth.ageBand === 'adult' ? 40 : 10
  if (quota.count >= limit || quota.active >= 2) return res.status(429).json({ message: 'You’ve reached Tara’s request limit. Try again later.' })
  quota.count += 1
  quota.active += 1
  quotas.set(id, quota)
  res.once('close', () => { quota.active -= 1 })
  next()
})

const maxMediaCharacters = 4 * Math.ceil(10 * 1024 * 1024 / 3)
function allowedAttachment(file, types) {
  return file && types.has(file.mimeType) && typeof file.data === 'string' &&
    file.data.length > 0 && file.data.length <= maxMediaCharacters && file.data.length % 4 === 0 &&
    /^[A-Za-z0-9+/]+=*$/.test(file.data)
}

function handle(run) {
  return async (req, res) => {
    const controller = new AbortController()
    res.once('close', () => controller.abort())
    try {
      const result = await run(req.body, controller.signal)
      if (!controller.signal.aborted) res.json(result)
    } catch (error) {
      if (!controller.signal.aborted) {
        res.status(error.statusCode || 502).json({ message: error.statusCode ? error.message : 'Tara could not complete this request.' })
      }
    }
  }
}

const invalid = (message) => Object.assign(new Error(message), { statusCode: 400 })

router.post('/chat', smallBody, handle((body, signal) => {
  const { provider, messages } = body ?? {}
  if (!Array.isArray(messages) || !messages.length || messages.length > 13 ||
    messages.some((entry) => !entry || !['user', 'assistant'].includes(entry.role) ||
      typeof entry.text !== 'string' || !entry.text.trim() || entry.text.length > (entry.role === 'user' ? 2000 : 6000)) ||
    messages.at(-1).role !== 'user') {
    throw invalid('Enter a study question to send to Tara.')
  }
  return generateChat(provider, messages, signal)
}))

const audioTypes = new Set(Object.keys(audioExtensions))
router.post('/transcribe', attachmentBody, handle((body, signal) => {
  if (!allowedAttachment(body, audioTypes)) throw invalid('Choose a supported recording under 10 MB.')
  return transcribeAudio({ data: body.data, mimeType: body.mimeType }, signal)
}))

router.post('/study-pack', attachmentBody, handle((body, signal) => {
  const { mode, topic, text, attachment, course } = body ?? {}
  if (!['notes', 'schedule', 'recording'].includes(mode) || typeof text !== 'string' || text.length > 48002 ||
    typeof topic !== 'string' || topic.length > 150 || (!text.trim() && !attachment) ||
    (course !== undefined && course !== 'aqa-gcse-biology') ||
    (attachment && (!allowedAttachment(attachment, mode === 'recording' ? audioTypes : scheduleFiles) ||
      typeof attachment.name !== 'string' || attachment.name.length > 255))) {
    throw invalid('Add supported study material under 10 MB.')
  }
  return generateStudyMaterial({ mode, topic, text, attachment, course }, signal)
}))

module.exports = router
