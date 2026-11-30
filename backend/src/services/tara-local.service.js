const { spawn } = require('node:child_process')
const { existsSync } = require('node:fs')
const { mkdtemp, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

function localRuntime() {
  const binary = process.env.TARA_LOCAL_BINARY
  return process.env.NODE_ENV === 'development' && binary && existsSync(binary) ? binary : null
}

function runLocal(command, args, input, signal) {
  const binary = localRuntime()
  if (!binary) throw Object.assign(new Error('Tara’s local model is unavailable.'), { statusCode: 503 })

  return new Promise((resolve, reject) => {
    const child = spawn(binary, [command, ...args], {
      signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
      stdio: ['pipe', 'pipe', 'ignore'],
    })
    child.stdin.on('error', () => {})
    child.stdin.end(input ? JSON.stringify(input) : undefined)
    let output = ''
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk) => { output += chunk })
    child.once('error', reject)
    child.once('close', (code) => {
      if (code !== 0) {
        reject(new Error('The local model could not complete the request.'))
        return
      }
      try {
        resolve(JSON.parse(output))
      } catch (error) {
        reject(error)
      }
    })
  })
}

function localChat(messages, instructions, signal) {
  return runLocal('chat', [], { instructions, messages }, signal)
}

async function localTranscription(attachment, extension, signal) {
  const directory = await mkdtemp(join(tmpdir(), 'tara-voice-'))
  try {
    const file = join(directory, `clip.${extension}`)
    await writeFile(file, Buffer.from(attachment.data, 'base64'), { mode: 0o600 })
    return await runLocal('transcribe', [file], undefined, signal)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

module.exports = { localRuntime, localChat, localTranscription }
