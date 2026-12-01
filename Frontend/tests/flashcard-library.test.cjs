const { test } = require('node:test')
const assert = require('node:assert/strict')
const { getDueFlashcards, mergeLegacyFlashcardDecks, normaliseFlashcardLibrary } = require('../lib/flashcard-library.ts')

const now = 1_796_000_000_000
const card = {
  id: 'generated-cell',
  front: 'What is the role of the nucleus?',
  back: 'It contains genetic material.',
  subject: 'Biology',
  dueAt: now + 86_400_000,
  ease: 2.2,
  intervalDays: 3,
  reviews: 4,
  correctReviews: 3,
  lastReviewedAt: now - 172_800_000,
  evidence: { source: 'pdf', page: 2, excerpt: 'The nucleus contains genetic material.' },
}

test('older generated cards gain a subject deck without altering reviews or due dates', () => {
  const library = normaliseFlashcardLibrary([], [card])
  assert.deepEqual(library.flashcardDecks.map(({ subject }) => subject), ['Biology'])
  assert.deepEqual(library.flashcards[0], { ...card, deckId: library.flashcardDecks[0].id })
  assert.equal(getDueFlashcards(library.flashcards, now).length, 0)
})

test('merging manual decks preserves review history and examples without inflating due counts', () => {
  const legacy = [{
    id: 'uk-deck-science',
    title: 'Cell biology',
    subject: 'Biology',
    color: '#a6c596',
    cards: [
      { id: 'uk-card-osmosis', front: 'What moves in osmosis?', back: 'Water.', reviews: 0, correctReviews: 0 },
      { id: 'manual', front: 'What is mitosis?', back: 'Cell division.', reviews: 6, correctReviews: 3, lastReviewed: now },
      { id: 'manual', front: 'What is diffusion?', back: 'Movement down a concentration gradient.', reviews: 1, correctReviews: 0 },
    ],
  }]
  const library = mergeLegacyFlashcardDecks(normaliseFlashcardLibrary([], [card]), legacy)
  assert.equal(library.flashcards.length, 4)
  assert.equal(new Set(library.flashcards.map(({ id }) => id)).size, 4)
  assert.equal(library.flashcards.find(({ front }) => front === 'What is mitosis?').lastReviewedAt, now)
  assert.deepEqual(getDueFlashcards(library.flashcards, now).map(({ front }) => front), ['What is diffusion?'])
  const updated = { ...library, flashcards: library.flashcards.map((saved) =>
    saved.front === 'What is mitosis?' ? { ...saved, reviews: 7 } : saved) }
  assert.deepEqual(mergeLegacyFlashcardDecks(updated, legacy), updated)
})

test('round-trips the same deck, source evidence and due count on reload', () => {
  const stored = normaliseFlashcardLibrary([], [card, { ...card, id: 'ungraded', dueAt: now }])
  const backup = JSON.parse(JSON.stringify(stored))
  const restored = normaliseFlashcardLibrary(backup.flashcardDecks, backup.flashcards)
  assert.deepEqual(restored, stored)
  assert.equal(getDueFlashcards(restored.flashcards, now).length, 1)
  assert.equal(getDueFlashcards(restored.flashcards, card.dueAt).length, 2)
})
