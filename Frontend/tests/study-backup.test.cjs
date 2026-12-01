const assert = require('node:assert/strict')
const { registerHooks } = require('node:module')
const { test } = require('node:test')

// Metro resolves bare TypeScript file extensions. Match that behavior just for this module.
const hook = registerHooks({
  resolve(specifier, context, next) {
    const isLearningConfig = specifier === '../constants/learning' && context.parentURL?.endsWith('/lib/study-backup.ts')
    return next(isLearningConfig ? '../constants/learning.ts' : specifier, context)
  },
})
const { createStudyBackup, readStudyBackup } = require('../lib/study-backup.ts')
hook.deregister()
const { getDueFlashcards, normaliseFlashcardLibrary } = require('../lib/flashcard-library.ts')

const today = '2026-12-01'
const now = Date.parse(today)
const card = {
  id: 'bio-card', front: 'What is osmosis?', back: 'Water moves through a partially permeable membrane.',
  dueAt: now, subject: 'Biology', reviews: 2, correctReviews: 1, ease: 2, intervalDays: 1,
  evidence: { source: 'pdf', page: 2, excerpt: 'Water passes through a partially permeable membrane.' },
}
const library = normaliseFlashcardLibrary([], [card])
const knowledge = JSON.stringify({ version: 1, state: library })
const progress = {
  tasks: [{
    id: 'biology-focus', title: 'Osmosis', priority: 'Medium Priority', durationMinutes: 25,
    createdAt: now, isCompleted: false, dueDate: today, reviewDeckId: library.flashcardDecks[0].id,
  }],
  sessionHistory: [{ date: today, minutes: 25, sessions: 1, moodRatings: [] }],
  blockedApps: [],
  examTracker: { examName: 'GCSE Biology', examBoard: 'AQA', examDate: '', targetScore: '', subjects: [] },
  xp: 25,
}

test('study backup preserves a Rhythm task, due card, and source excerpt', () => {
  const restored = readStudyBackup(createStudyBackup(progress, knowledge))
  assert.deepEqual(restored.progress, progress)
  const cards = JSON.parse(restored.knowledge).state.flashcards
  assert.deepEqual(cards[0].evidence, card.evidence)
  assert.equal(getDueFlashcards(cards, now).length, 1)
})

test('study backup accepts the legacy deck format and rejects invalid dates', () => {
  const deck = {
    id: 'legacy', title: 'Manual biology', subject: 'Biology', color: '#fff',
    cards: [{ id: 'old-card', front: 'Question', back: 'Answer', correctReviews: 1, reviews: 2 }],
  }
  const legacy = { ...progress, version: '1.4.2', decks: [deck] }
  assert.deepEqual(readStudyBackup(JSON.stringify(legacy)).legacyDecks, [deck])
  const invalid = JSON.parse(createStudyBackup(progress, knowledge))
  invalid.progress.tasks[0].dueDate = '2026-02-30'
  assert.equal(readStudyBackup(JSON.stringify(invalid)), null)
  assert.equal(readStudyBackup('{"tasks": []}'), null)
})
