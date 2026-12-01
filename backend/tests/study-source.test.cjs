const { test } = require('node:test')
const assert = require('node:assert/strict')
const { matchEvidence, readDocumentSource } = require('../src/services/study-source')

test('can cite only the page containing the quoted source text', async () => {
  const pages = [
    { number: 1, text: 'Xylem carries water and minerals.' },
    { number: 2, text: 'Phloem transports\n sugars.' },
    { number: 21, text: 'This page is outside the preview source limit.' },
  ]
  const invalidPdf = { mimeType: 'application/pdf', data: 'dGVzdA==' }
  const sections = await readDocumentSource(invalidPdf, new AbortController().signal, async () => pages)
  assert.equal(sections.length, 2)
  assert.equal(matchEvidence({ sourceId: 'pdf-1', excerpt: 'Phloem transports sugars.' }, sections), undefined)
  assert.deepEqual(matchEvidence({ sourceId: 'pdf-2', excerpt: 'Phloem transports sugars.' }, sections), {
    excerpt: 'Phloem transports sugars.', source: 'pdf', assisted: true, page: 2,
  })
})

test('rejects an invented sentence and preserves a matched transcript excerpt', () => {
  const sections = [{ id: 'transcript', source: 'transcript', assisted: true, text: 'Mitosis creates two genetically identical cells.' }]
  assert.equal(matchEvidence({ sourceId: 'transcript', excerpt: 'Mitosis creates four cells.' }, sections), undefined)
  assert.deepEqual(matchEvidence({ sourceId: 'transcript', excerpt: 'two genetically identical cells.' }, sections), {
    excerpt: 'two genetically identical cells.', source: 'transcript', assisted: true,
  })
})
