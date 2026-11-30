const { execFileSync } = require('node:child_process')
const { randomBytes, randomUUID } = require('node:crypto')
const { mkdtempSync, rmSync } = require('node:fs')
const { isIPv4 } = require('node:net')
const { networkInterfaces, tmpdir } = require('node:os')
const { join } = require('node:path')
const express = require('express')
const jwt = require('jsonwebtoken')

if (process.platform !== 'darwin' || process.env.NODE_ENV === 'production') {
  throw new Error('The Tara preview runs on a development Mac with Apple Intelligence available.')
}

const cache = mkdtempSync(join(tmpdir(), 'sagemode-tara-'))
process.once('exit', () => rmSync(cache, { recursive: true, force: true }))
const binary = join(cache, 'tara-local')
execFileSync('swiftc', [
  '-module-cache-path', join(cache, 'modules'), join(__dirname, 'scripts', 'tara-local.swift'), '-o', binary,
], { stdio: 'inherit', timeout: 90_000 })

const capability = JSON.parse(execFileSync(binary, ['probe'], { encoding: 'utf8', timeout: 15_000 }))
if (!capability.chat) throw new Error('Apple Intelligence is unavailable. Enable it in System Settings and wait for the model to finish downloading.')

process.env.NODE_ENV = 'development'
process.env.JWT_ACCESS_SECRET = randomBytes(32).toString('hex')
process.env.TARA_LOCAL_BINARY = binary
process.env.TARA_LOCAL_TRANSCRIPTION = capability.transcription ? '1' : '0'

const taraRoutes = require('./src/routes/tara.routes')
const app = express()
const port = 5050
const deviceOption = process.argv.indexOf('--device-ip')
const deviceIp = deviceOption === -1 ? undefined : process.argv[deviceOption + 1]
const isPrivate = (address) => isIPv4(address) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address)
let phoneInterface
if (deviceOption !== -1) {
  if (!deviceIp || !isPrivate(deviceIp)) throw new Error('Use --device-ip with the phone’s private IPv4 address.')
  const route = execFileSync('/sbin/route', ['-n', 'get', deviceIp], { encoding: 'utf8', timeout: 5_000 })
  const interfaceName = route.match(/^\s*interface:\s*(\S+)/m)?.[1]
  phoneInterface = networkInterfaces()[interfaceName]?.find(({ address, family, internal }) =>
    family === 'IPv4' && !internal && isPrivate(address) && address !== deviceIp,
  )
  if (!phoneInterface) throw new Error('This Mac has no private IPv4 route to the phone.')
}
const hosts = new Set(['127.0.0.1', 'localhost'])
if (phoneInterface) hosts.add(phoneInterface.address)

app.disable('x-powered-by')
app.use((req, res, next) => {
  const peer = req.socket.remoteAddress?.replace(/^::ffff:/, '')
  const allowed = peer === '127.0.0.1' || (phoneInterface && peer === deviceIp && req.socket.localAddress === phoneInterface.address)
  if (!allowed || !hosts.has(req.hostname)) return res.sendStatus(403)
  if (req.headers.origin) {
    let origin
    try {
      origin = new URL(req.headers.origin)
    } catch {
      return res.sendStatus(403)
    }
    if (!hosts.has(origin.hostname)) return res.sendStatus(403)
    res.setHeader('Access-Control-Allow-Origin', origin.origin)
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.vary('Origin')
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

const sessions = new Map()
const ageBands = new Set(['13-15', '16-17', 'adult'])
app.post('/v1/tara/preview-session', express.json({ limit: '1kb' }), (req, res) => {
  const { ageBand, installationId } = req.body ?? {}
  if (!ageBands.has(ageBand)) return res.status(422).json({ message: 'Confirm your age before using Tara.' })
  const now = Date.now()
  for (const [address, entry] of sessions) {
    if (entry.resetAt <= now) sessions.delete(address)
  }
  const peer = req.socket.remoteAddress
  const entry = sessions.get(peer) ?? { count: 0, resetAt: now + 60 * 60_000 }
  if (entry.count >= 20) return res.status(429).json({ message: 'Tara has reached its local sign-in limit for now.' })
  entry.count += 1
  sessions.set(peer, entry)

  const id = /^local-[a-f0-9-]{36}$/i.test(installationId ?? '') ? installationId : `local-${randomUUID()}`
  const accessToken = jwt.sign({ sub: id, ageBand }, process.env.JWT_ACCESS_SECRET, { expiresIn: '7d' })
  return res.json({ data: { accessToken, user: { id, email: '', ageBand } } })
})

app.use('/v1/tara', taraRoutes)
app.use((error, _req, res, _next) => {
  const status = error.statusCode || 500
  res.status(status).json({ message: status < 500 ? error.message : 'Tara could not complete the request.' })
})

const servers = [app.listen(port, '127.0.0.1', () => {
  console.log(`Tara preview is ready at http://127.0.0.1:${port}/v1`)
})]
if (phoneInterface) {
  servers.push(app.listen(port, phoneInterface.address, () => {
    console.log(`Tara preview is ready for ${deviceIp} at http://${phoneInterface.address}:${port}/v1`)
  }))
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => servers.forEach((server) => server.close()))
}
