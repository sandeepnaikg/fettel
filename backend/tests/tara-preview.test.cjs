const assert = require('node:assert/strict')
const { once } = require('node:events')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')

const fetchApi = globalThis.fetch
const secret = 'test-signing-secret-for-synthetic-tara-preview'
const chapterNote = 'The nucleus contains genetic material.'
const scheduleNote = 'Tuesday: cell structure. The nucleus contains genetic material.'

function openAIOutput(text) {
  return Response.json({ output: [{ type: 'message', content: [{ type: 'output_text', text }] }] })
}

test('hosted Tara supports chat, dictation, and sourced study cards with one adult-only provider', { timeout: 15_000 }, async (t) => {
  process.env.NODE_ENV = 'production'
  process.env.TARA_ADULT_PREVIEW = '1'
  process.env.JWT_ACCESS_SECRET = secret
  process.env.OPENAI_API_KEY = 'synthetic-key'
  process.env.GEMINI_API_KEY = 'synthetic-gemini-must-not-be-selected'
  process.env.TARA_OPENAI_MODEL = 'gpt-5-mini'

  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url)
    assert.equal(options.headers.Authorization, 'Bearer synthetic-key')
    if (url === 'https://api.openai.com/v1/audio/transcriptions') {
      assert.equal(options.body.get('model'), 'gpt-4o-mini-transcribe')
      assert.equal(options.body.get('file').type, 'audio/wav')
      return Response.json({ text: chapterNote })
    }

    assert.equal(url, 'https://api.openai.com/v1/responses')
    const body = JSON.parse(options.body)
    assert.equal(body.model, 'gpt-5-mini')
    assert.equal(body.store, false)
    if (!body.text) return openAIOutput('The nucleus contains genetic material.')

    assert.equal(body.text.format.type, 'json_object')
    const parts = body.input[0].content
    if (parts.some((part) => part.type === 'input_image')) {
      assert.match(parts.find((part) => part.type === 'input_image').image_url, /^data:image\/png;base64,/)
      return openAIOutput(JSON.stringify({ pages: [{ number: 1, text: scheduleNote }] }))
    }
    const prompt = parts[0].text
    const sourceId = prompt.includes('"id":"photo-1"') ? 'photo-1' : 'transcript'
    assert.ok(prompt.includes(chapterNote))
    return openAIOutput(JSON.stringify({
      title: 'Cell structure',
      summary: 'Revise the nucleus.',
      topics: ['Cell structure'],
      steps: ['Explain the role of the nucleus.'],
      cards: [
        { front: 'What does the nucleus contain?', back: 'Genetic material.', evidence: { sourceId, excerpt: chapterNote } },
        { front: 'Ungrounded question', back: 'An unsupported answer.', evidence: { sourceId, excerpt: 'This is absent from the source.' } },
      ],
    }))
  })

  const app = express()
  app.use('/v1/tara', require('../src/routes/tara.routes'))
  app.use((error, _req, res, _next) => res.status(error.statusCode || 500).json({ message: error.message }))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => {
    server.close(resolve)
    server.closeAllConnections()
  }))
  const base = `http://127.0.0.1:${server.address().port}/v1/tara`

  const get = async (path) => fetchApi(base + path, { signal: AbortSignal.timeout(3000) })
  const post = async (path, body, age) => fetchApi(base + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(age ? { Authorization: `Bearer ${jwt.sign({ sub: `test-${age}`, ageBand: age }, secret)}` } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(3000),
  })

  const capabilities = await (await get('/providers')).json()
  assert.deepEqual(capabilities.providers, ['openai'])
  assert.equal(capabilities.transcription, true)
  assert.equal(capabilities.studyPacks, true)
  assert.equal(capabilities.studyPackProvider, 'openai')
  assert.equal(capabilities.minimumAge, 18)

  const chat = { provider: 'openai', messages: [{ role: 'user', text: 'What does the nucleus contain?' }] }
  assert.equal((await post('/chat', chat)).status, 401)
  assert.equal((await post('/chat', chat, '16-17')).status, 403)
  assert.equal((await post('/transcribe', {}, '16-17')).status, 403)
  assert.equal((await post('/study-pack', {}, '13-15')).status, 403)
  assert.equal(calls.length, 0)

  const answer = await post('/chat', chat, 'adult')
  assert.equal(answer.status, 200)
  assert.deepEqual(await answer.json(), { text: chapterNote, provider: 'openai' })

  const audio = { mimeType: 'audio/wav', data: Buffer.from('synthetic WAV transport fixture').toString('base64') }
  const dictation = await post('/transcribe', audio, 'adult')
  assert.equal(dictation.status, 200)
  assert.deepEqual(await dictation.json(), { text: chapterNote })

  const recording = await post('/study-pack', {
    mode: 'recording',
    topic: 'Cell structure',
    text: '',
    course: 'aqa-gcse-biology',
    attachment: { ...audio, name: 'source.wav' },
  }, 'adult')
  assert.equal(recording.status, 200)
  const recordingPack = await recording.json()
  assert.equal(recordingPack.transcript, chapterNote)
  assert.equal(recordingPack.cards.length, 1)
  assert.deepEqual(recordingPack.cards[0].evidence, { source: 'transcript', excerpt: chapterNote, assisted: true })

  const photo = await post('/study-pack', {
    mode: 'schedule',
    topic: 'Cell structure',
    text: '',
    course: 'aqa-gcse-biology',
    attachment: {
      mimeType: 'image/png',
      data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aNn8AAAAASUVORK5CYII=',
      name: 'schedule.png',
    },
  }, 'adult')
  assert.equal(photo.status, 200)
  const photoPack = await photo.json()
  assert.deepEqual(photoPack.topics, ['Cell structure'])
  assert.equal(photoPack.cards.length, 1)
  assert.deepEqual(photoPack.cards[0].evidence, { source: 'photo', excerpt: chapterNote, assisted: true })
  assert.equal(calls.length, 6)
})

test('OpenAI study OCR uses an inline PDF without creating a stored file', async (t) => {
  const previousKey = process.env.OPENAI_API_KEY
  process.env.OPENAI_API_KEY = 'synthetic-key'
  t.after(() => {
    if (previousKey) process.env.OPENAI_API_KEY = previousKey
    else delete process.env.OPENAI_API_KEY
  })
  const { openAIStudyJson } = require('../src/services/tara-openai-study.service')
  const output = await openAIStudyJson([
    { text: 'Read the PDF text.' },
    { inlineData: { mimeType: 'application/pdf', data: 'JVBERg==' } },
  ], 'Copy source text.', new AbortController().signal, async (_url, _headers, body) => {
    assert.equal(body.store, false)
    assert.deepEqual(body.input[0].content[1], {
      type: 'input_file',
      filename: 'study-source.pdf',
      file_data: 'data:application/pdf;base64,JVBERg==',
    })
    return { output: [{ type: 'message', content: [{ type: 'output_text', text: '{"pages":[]}' }] }] }
  })
  assert.equal(output, '{"pages":[]}')
})
