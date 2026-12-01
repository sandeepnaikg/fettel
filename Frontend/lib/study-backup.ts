import { examBoards } from '../constants/learning'
import type { AppType, DaySession, ExamTracker, FlashcardDeckItem, Task } from '../context/AppContext'

export type StudyProgressSnapshot = {
  tasks: Task[]
  sessionHistory: DaySession[]
  blockedApps: AppType[]
  examTracker: ExamTracker
  xp: number
}

type StudyBackup = {
  progress?: StudyProgressSnapshot
  knowledge?: string
  legacyDecks?: FlashcardDeckItem[]
}

export const MAX_BACKUP_BYTES = 12 * 1024 * 1024

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const text = (value: unknown): value is string => typeof value === 'string'
const flag = (value: unknown): value is boolean => typeof value === 'boolean'
const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const list = <T>(value: unknown, check: (item: unknown) => item is T): value is T[] =>
  Array.isArray(value) && value.every(check)
const optional = (value: unknown, check: (item: unknown) => boolean) => value === undefined || check(value)
const date = (value: unknown) => text(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value

function task(value: unknown): value is Task {
  return record(value) && text(value.id) && text(value.title) && text(value.priority) && number(value.durationMinutes) &&
    flag(value.isCompleted) && number(value.createdAt) && optional(value.completedAt, number) &&
    optional(value.breakdownSteps, (steps) => list(steps, text)) && optional(value.notes, text) &&
    optional(value.source, (source) => source === 'manual' || source === 'ai') &&
    optional(value.dueDate, (dueDate) => dueDate === '' || date(dueDate)) && optional(value.scheduledTime, text) &&
    optional(value.subject, text) && optional(value.reviewDeckId, text) &&
    optional(value.subtasks, (items) => Array.isArray(items) && items.every(
      (item) => record(item) && text(item.id) && text(item.title) && flag(item.completed),
    ))
}

function session(value: unknown): value is DaySession {
  return record(value) && date(value.date) && number(value.minutes) && number(value.sessions) &&
    list(value.moodRatings, text) && optional(value.debtRepaid, number)
}

function blockedApp(value: unknown): value is AppType {
  return record(value) && text(value.id) && text(value.name) && text(value.icon) && flag(value.locked) &&
    number(value.dailyLimitMinutes) && number(value.todayUsageMinutes) && list(value.usageHistory, number) &&
    number(value.focusDebtMinutes) && date(value.usageDate)
}

function exam(value: unknown): value is ExamTracker {
  return record(value) && text(value.examName) && text(value.targetScore) && (value.examDate === '' || date(value.examDate)) &&
    optional(value.examBoard, (board) => examBoards.some((candidate) => candidate === board)) &&
    Array.isArray(value.subjects) && value.subjects.every((subject) =>
      record(subject) && text(subject.id) && text(subject.name) && text(subject.icon) &&
      Array.isArray(subject.chapters) && subject.chapters.every((chapter: unknown) =>
        record(chapter) && text(chapter.id) && text(chapter.title) && flag(chapter.completed),
      ),
    )
}

function legacyDeck(value: unknown): value is FlashcardDeckItem {
  return record(value) && text(value.id) && text(value.title) && text(value.subject) && text(value.color) &&
    Array.isArray(value.cards) && value.cards.every((card) =>
      record(card) && text(card.id) && text(card.front) && text(card.back) &&
      number(card.reviews) && number(card.correctReviews) && optional(card.lastReviewed, number),
    )
}

function readProgress(value: unknown): StudyProgressSnapshot | undefined {
  if (!record(value) || !list(value.tasks, task) || !list(value.sessionHistory, session) ||
      !list(value.blockedApps, blockedApp) || !exam(value.examTracker) || !number(value.xp)) return undefined
  return {
    tasks: value.tasks, sessionHistory: value.sessionHistory, blockedApps: value.blockedApps,
    examTracker: value.examTracker, xp: value.xp,
  }
}

export function createStudyBackup(progress: StudyProgressSnapshot, knowledge: string) {
  return JSON.stringify({
    format: 'sagemode-study-backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    progress,
    knowledge: JSON.parse(knowledge) as unknown,
  }, null, 2)
}

export function readStudyBackup(raw: string): StudyBackup | null {
  if (!raw.length || raw.length > MAX_BACKUP_BYTES) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!record(parsed)) return null
    if (parsed.format === 'sagemode-study-backup' && parsed.version === 2) {
      const progress = readProgress(parsed.progress)
      if (!progress || !record(parsed.knowledge)) return null
      return { progress, knowledge: JSON.stringify(parsed.knowledge) }
    }
    if (parsed.version === '1.4.2') {
      const progress = readProgress(parsed)
      if (!progress || !list(parsed.decks, legacyDeck)) return null
      return { progress, legacyDecks: parsed.decks }
    }
    if (parsed.version === 1 && record(parsed.state)) return { knowledge: raw }
    return null
  } catch {
    return null
  }
}
