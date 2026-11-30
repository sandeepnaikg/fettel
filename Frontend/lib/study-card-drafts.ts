export type StudyCardKind = 'recall' | 'concept' | 'application'

export interface StudyCardDraft {
  front: string
  back: string
  subject?: string
  kind?: StudyCardKind
}

export interface StudyPack {
  title: string
  summary: string
  steps: string[]
  cards: StudyCardDraft[]
  transcript?: string
  source: 'ai' | 'local'
}

export function cardsFromNotes(text: string, topic?: string): StudyCardDraft[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim().replace(/^[-*•]\s+/, '')).filter(Boolean)
  const cards: StudyCardDraft[] = []
  const seen = new Set<string>()

  function add(front: string, back: string) {
    const question = front.trim()
    const answer = back.trim()
    const key = question.toLowerCase()
    if (!question || !answer || seen.has(key)) return
    seen.add(key)
    cards.push({ front: question, back: answer, subject: topic, kind: 'recall' })
  }

  for (let index = 0; index < lines.length && cards.length < 8; index += 1) {
    const line = lines[index]
    const question = line.match(/^(?:Q(?:uestion)?[.:]\s*)?(.+\?)$/i)?.[1]
      ?? line.match(/^Q(?:uestion)?[.:]\s*(.+)$/i)?.[1]
    const answer = lines[index + 1]?.match(/^A(?:nswer)?[.:]\s*(.+)$/i)?.[1]
    if (question && (answer || lines[index + 1] && !/^Q(?:uestion)?[.:]/i.test(lines[index + 1]))) {
      add(question, answer ?? lines[index + 1])
      index += 1
      continue
    }

    // Keep times like 09:30 together, so timetable entries still have a useful cue.
    const definition = line.match(/^(.+?)(?::\s+|(?<!\d):(?!\d)|\s+[—–]\s+|\s*=\s*)(.+)$/)
    if (definition) {
      const [, cue, definitionText] = definition
      add(line.includes('=') && /^\s*[\d(]/.test(cue) ? `What is ${cue.trim()}?` : `What do your notes say about ${cue.trim()}?`, definitionText)
      continue
    }

    const words = line.split(/\s+/)
    const cue = words.slice(0, Math.min(4, words.length - 1)).join(' ').replace(/[,:;.!?]+$/, '')
    const noteTitle = topic?.trim() || 'this note'
    add(cue ? `How does the note starting “${cue.slice(0, 60)}” continue?` : `What is point ${index + 1} in ${noteTitle}?`, line)
  }

  return cards
}
