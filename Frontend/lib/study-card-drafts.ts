export type StudyCardKind = 'recall' | 'concept' | 'application'
export type StudyCourse = 'aqa-gcse-biology'

export const aqaBiologyCourse = { id: 'aqa-gcse-biology', label: 'AQA GCSE Biology' } as const

export interface StudyCardEvidence {
  excerpt: string
  source: 'notes' | 'pdf' | 'photo' | 'transcript'
  page?: number
  assisted?: boolean
}

export interface StudyCardDraft {
  front: string
  back: string
  subject?: string
  kind?: StudyCardKind
  evidence?: StudyCardEvidence
  origin?: 'ai-topic'
}

export interface PlannerCardBatch {
  title: string
  topic: string
  content: string
  source: 'notes' | 'lesson' | 'topic'
  cards: StudyCardDraft[]
}

export function parsePlannerModelOutput(text: string): { steps?: unknown; topic?: unknown; subject?: unknown; cards?: unknown } {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1) return {}

  const decode = (value: string | undefined): unknown => {
    if (!value) return undefined
    try {
      return JSON.parse(value)
    } catch {
      return undefined
    }
  }

  const result = decode(text.slice(start, end + 1))
  if (result && typeof result === 'object' && !Array.isArray(result)) return result

  // A short response budget may end part-way through the last card.
  const steps = decode(text.match(/"steps"\s*:\s*(\[\s*(?:"(?:\\.|[^"\\])*"\s*,?\s*)+\])/u)?.[1])
  if (!Array.isArray(steps)) return {}
  const cardStart = /"cards"\s*:\s*\[/u.exec(text)
  const cardText = cardStart ? text.slice(cardStart.index + cardStart[0].length) : ''
  const cards: unknown[] = []
  for (const [row] of cardText.matchAll(/\[\s*(?:"(?:\\.|[^"\\])*"\s*,?\s*)+\]/gu)) {
    const card = decode(row)
    if (Array.isArray(card)) cards.push(card)
    if (cards.length === 8) break
  }
  return {
    steps,
    topic: decode(text.match(/"topic"\s*:\s*("(?:\\.|[^"\\])*")/u)?.[1]),
    subject: decode(text.match(/"subject"\s*:\s*("(?:\\.|[^"\\])*")/u)?.[1]),
    cards,
  }
}

export function samePlannerCardSource(batch: PlannerCardBatch, note: { title: string; content: string; plannerSource?: PlannerCardBatch['source'] }) {
  const compact = (text: string) => text.trim().replace(/\s+/g, ' ')
  return batch.source === note.plannerSource &&
    compact(batch.title).toLocaleLowerCase('en-GB') === compact(note.title).toLocaleLowerCase('en-GB') &&
    (batch.source === 'topic' || compact(batch.content) === compact(note.content))
}

export function readPlannerStudyCards(value: unknown, subject: string, notes?: string): StudyCardDraft[] {
  if (!Array.isArray(value)) return []
  const compact = (text: string) => text.trim().replace(/\s+/g, ' ')
  const source = notes && compact(notes)
  const cards: StudyCardDraft[] = []
  const questions = new Set<string>()
  for (const item of value.slice(0, 8)) {
    if (!Array.isArray(item)) continue
    const [rawQuestion, rawAnswer, kind, quote] = item as unknown[]
    const front = typeof rawQuestion === 'string' ? compact(rawQuestion) : ''
    const back = typeof rawAnswer === 'string' ? compact(rawAnswer) : ''
    const key = front.toLocaleLowerCase('en-GB').replace(/[.!?]+$/, '')
    if (front.length < 8 || front.length > 220 || back.length < 2 || back.length > 400 ||
        key === back.toLocaleLowerCase('en-GB').replace(/[.!?]+$/, '') || questions.has(key)) continue
    const suppliedExcerpt = typeof quote === 'string' ? compact(quote) : ''
    const literalStart = source?.toLocaleLowerCase('en-GB').indexOf(back.toLocaleLowerCase('en-GB')) ?? -1
    const excerpt = suppliedExcerpt || (literalStart >= 0 ? source?.slice(literalStart, literalStart + back.length) ?? '' : '')
    if (source && (excerpt.length < 8 || excerpt.length > 450 || !source.includes(excerpt))) continue
    questions.add(key)
    cards.push({
      front, back, subject: subject || undefined, kind: kind === 'concept' || kind === 'application' ? kind : 'recall',
      ...(source ? { evidence: { source: 'notes' as const, excerpt } } : { origin: 'ai-topic' as const }),
    })
    if (cards.length === 3) break
  }
  return cards
}

export interface StudyPack {
  title: string
  summary: string
  steps: string[]
  topics: string[]
  cards: StudyCardDraft[]
  transcript?: string
  source: 'ai' | 'local'
}

export function cardsFromNotes(text: string, topic?: string): StudyCardDraft[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim().replace(/^[-*•]\s+/, '')).filter(Boolean)
  const cards: StudyCardDraft[] = []
  const seen = new Set<string>()

  function add(front: string, back: string, excerpt: string) {
    const question = front.trim()
    const answer = back.trim()
    const key = question.toLowerCase()
    if (!question || !answer || seen.has(key)) return
    seen.add(key)
    cards.push({
      front: question, back: answer, subject: topic, kind: 'recall',
      evidence: { source: 'notes', excerpt: excerpt.slice(0, 450) },
    })
  }

  for (let index = 0; index < lines.length && cards.length < 8; index += 1) {
    const line = lines[index]
    const question = line.match(/^(?:Q(?:uestion)?[.:]\s*)?(.+\?)$/i)?.[1]
      ?? line.match(/^Q(?:uestion)?[.:]\s*(.+)$/i)?.[1]
    const answer = lines[index + 1]?.match(/^A(?:nswer)?[.:]\s*(.+)$/i)?.[1]
    if (question && (answer || lines[index + 1] && !/^Q(?:uestion)?[.:]/i.test(lines[index + 1]))) {
      add(question, answer ?? lines[index + 1], lines[index + 1])
      index += 1
      continue
    }

    // Keep times like 09:30 together, so timetable entries still have a useful cue.
    const definition = line.match(/^(.+?)(?::\s+|(?<!\d):(?!\d)|\s+[—–]\s+|\s*=\s*)(.+)$/)
    if (definition) {
      const [, cue, definitionText] = definition
      add(line.includes('=') && /^\s*[\d(]/.test(cue) ? `What is ${cue.trim()}?` : `What do your notes say about ${cue.trim()}?`, definitionText, line)
      continue
    }

    const words = line.split(/\s+/)
    const cue = words.slice(0, Math.min(4, words.length - 1)).join(' ').replace(/[,:;.!?]+$/, '')
    const noteTitle = topic?.trim() || 'this note'
    add(cue ? `How does the note starting “${cue.slice(0, 60)}” continue?` : `What is point ${index + 1} in ${noteTitle}?`, line, line)
  }

  return cards
}

export function studyTopicsFromText(text: string, topic: string, schedule: boolean) {
  if (!schedule && topic.trim()) return [topic.trim()]
  const topics = text.split(/\r?\n/).map((line) =>
    (schedule
      ? line.replace(/^\s*(?:Mon(?:day)?|Tue(?:sday)?|Wed(?:nesday)?|Thu(?:rsday)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?)\b/i, '')
        .replace(/^\s*[,;:•\-–—]*\s*(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/, '')
        .replace(/\b\d{1,2}:\d{2}(?:\s*[ap]m)?\b/gi, '')
      : line.split(/:\s|\s[—–]\s/)[0])
      .replace(/^[\s,;:•\-–—]+|[\s,;:•\-–—]+$/g, '').slice(0, 100),
  ).filter(Boolean)
  return topics.length ? [...new Set(topics)].slice(0, 6) : topic.trim() ? [topic.trim()] : []
}

export function studyEvidenceLabel({ source, page, assisted }: StudyCardEvidence) {
  if (source === 'pdf') return `${assisted ? 'AI-read PDF' : 'PDF'}${page ? ` · page ${page}` : ' excerpt'}`
  if (source === 'transcript') return 'AI transcript excerpt'
  if (source === 'photo') return 'AI-read photo excerpt'
  return 'Source notes'
}
