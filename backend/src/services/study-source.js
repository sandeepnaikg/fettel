const { execFile } = require('node:child_process')

const maxPage = 20
const maxSourceCharacters = 24_000

function readPdfText(bytes, signal) {
  return new Promise((resolve, reject) => {
    const child = execFile('pdftotext', ['-f', '1', '-l', String(maxPage), '-layout', '-', '-'], {
      signal, encoding: 'utf8', timeout: 7000, maxBuffer: 1024 * 1024,
    }, (error, text) => error ? reject(error) : resolve(text))
    child.stdin.on('error', () => {})
    child.stdin.end(bytes)
  })
}

function preparePages(pages, source, assisted) {
  const seen = new Set()
  const sections = []
  let remaining = maxSourceCharacters
  for (const page of pages) {
    if (!page || !Number.isInteger(page.number) || page.number < 1 || page.number > maxPage ||
      seen.has(page.number) || typeof page.text !== 'string') continue
    const text = page.text.trim().slice(0, remaining)
    if (!text) continue
    seen.add(page.number)
    sections.push({
      id: `${source}-${page.number}`, source, assisted, text,
      ...(source === 'pdf' ? { page: page.number } : {}),
    })
    remaining -= text.length
    if (remaining === 0) break
  }
  return sections
}

async function readDocumentSource(attachment, signal, extractText) {
  const pdf = attachment.mimeType === 'application/pdf'
  if (pdf) {
    try {
      const text = await readPdfText(Buffer.from(attachment.data, 'base64'), signal)
      const pages = text.split('\f').map((value, index) => ({ number: index + 1, text: value }))
      const sections = preparePages(pages, 'pdf', false)
      if (sections.length) return sections
    } catch (error) {
      if (signal.aborted) throw error
      // Poppler may be absent on development machines, or the PDF may be image-only.
    }
  }

  const pages = await extractText(attachment, pdf, maxPage)
  return preparePages(Array.isArray(pages) ? pages : [], pdf ? 'pdf' : 'photo', true)
}

function matchEvidence(evidence, sections) {
  if (!evidence || typeof evidence.excerpt !== 'string' || evidence.excerpt.length > 450) return undefined
  const section = sections.find(({ id }) => id === evidence.sourceId)
  if (!section) return undefined
  const normalise = (text) => text.normalize('NFKC').replace(/\s+/g, ' ').trim()
  const excerpt = normalise(evidence.excerpt)
  if (!excerpt || !normalise(section.text).includes(excerpt)) return undefined
  return {
    excerpt, source: section.source, assisted: section.assisted,
    ...(section.page ? { page: section.page } : {}),
  }
}

module.exports = { readDocumentSource, matchEvidence }
