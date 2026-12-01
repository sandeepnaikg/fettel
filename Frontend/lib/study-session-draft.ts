import { studyDateKey } from './study-dates'

export interface StudySessionDraft {
  title: string
  date: string
  time: string
  minutes: string
}

export function suggestStudySession(topic: string, now = new Date()): StudySessionDraft {
  const start = new Date(Math.ceil((now.getTime() + 60_000) / 900_000) * 900_000)
  const date = studyDateKey(start).split('-').reverse().join('/')
  const time = [start.getHours(), start.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
  return { title: `Revise ${topic}`.slice(0, 120), date, time, minutes: '25' }
}

export function checkedStudySession(draft: StudySessionDraft) {
  const title = draft.title.trim()
  if (!title) throw new Error('Enter a name for this focus session.')
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(draft.date.trim())
  const dueDate = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : ''
  const date = new Date(`${dueDate}T12:00:00Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dueDate) {
    throw new Error('Enter a valid date in DD/MM/YYYY format.')
  }
  const schedule = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(draft.time.trim())
  if (!schedule) throw new Error('Enter a 24-hour time such as 18:30.')
  const durationMinutes = Number(draft.minutes)
  if (!/^\d+$/.test(draft.minutes.trim()) || !Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 240) {
    throw new Error('Choose a session between 5 and 240 minutes.')
  }
  return { title, dueDate, scheduledTime: `${schedule[1].padStart(2, '0')}:${schedule[2]}`, durationMinutes }
}
