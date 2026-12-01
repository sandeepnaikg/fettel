import type { LearningTrackId } from '@/constants/learning'
import type { StudyCardDraft } from '@/lib/study-card-drafts'

export interface FlashcardDeck {
  id: string
  title: string
  subject: string
  color: string
}

export interface Flashcard extends StudyCardDraft {
  id: string
  deckId: string
  trackId?: LearningTrackId
  sourceTitle?: string
  dueAt: number
  intervalDays: number
  ease: number
  reviews: number
  correctReviews: number
  lastReviewedAt?: number
  example?: boolean
}

export type StoredFlashcard = Omit<Flashcard, 'deckId'> & { deckId?: string }
export type FlashcardLibrary = { flashcardDecks: FlashcardDeck[]; flashcards: Flashcard[] }

type LegacyCard = Pick<Flashcard, 'id' | 'front' | 'back' | 'reviews' | 'correctReviews'> & { lastReviewed?: number }
type LegacyDeck = FlashcardDeck & { cards: readonly LegacyCard[] }

const defaultDeckColor = '#e8cdb3'
const exampleCards = new Map([
  ['uk-deck-maths', 'uk-card-brackets'],
  ['uk-deck-science', 'uk-card-osmosis'],
  ['uk-deck-history', 'uk-card-evidence'],
])

export function buildSubjectDeck(subject?: string, deckId?: string): FlashcardDeck {
  const name = subject?.trim() || 'General'
  return {
    id: deckId || `subject:${name.toLocaleLowerCase('en-GB')}`,
    title: name === 'General' ? 'General revision' : name,
    subject: name,
    color: defaultDeckColor,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function isFlashcardDeck(value: unknown): value is FlashcardDeck {
  return isRecord(value) && typeof value.id === 'string' && !!value.id &&
    typeof value.title === 'string' && !!value.title && typeof value.subject === 'string' &&
    typeof value.color === 'string'
}

export function isStoredFlashcard(value: unknown): value is StoredFlashcard {
  if (!isRecord(value)) return false
  const evidence = value.evidence
  const validEvidence = evidence === undefined || (isRecord(evidence) &&
    typeof evidence.excerpt === 'string' &&
    (evidence.source === 'pdf' || evidence.source === 'transcript' || evidence.source === 'photo' || evidence.source === 'notes') &&
    (evidence.page === undefined || (typeof evidence.page === 'number' && Number.isInteger(evidence.page) && evidence.page > 0)))
  return validEvidence && typeof value.id === 'string' && !!value.id &&
    typeof value.front === 'string' && typeof value.back === 'string' &&
    typeof value.dueAt === 'number' && Number.isFinite(value.dueAt) &&
    typeof value.intervalDays === 'number' && Number.isFinite(value.intervalDays) && value.intervalDays > 0 &&
    typeof value.ease === 'number' && Number.isFinite(value.ease) && value.ease > 0 &&
    typeof value.reviews === 'number' && Number.isInteger(value.reviews) && value.reviews >= 0 &&
    typeof value.correctReviews === 'number' && Number.isInteger(value.correctReviews) &&
    value.correctReviews >= 0 && value.correctReviews <= value.reviews &&
    (value.deckId === undefined || typeof value.deckId === 'string') &&
    (value.subject === undefined || typeof value.subject === 'string')
}

export function normaliseFlashcardLibrary(decks: readonly unknown[], cards: readonly unknown[]): FlashcardLibrary {
  const knownDecks = new Map(decks.filter(isFlashcardDeck).map((deck) => [deck.id, deck]))
  const flashcards = new Map<string, Flashcard>()

  for (const card of cards) {
    if (!isStoredFlashcard(card) || flashcards.has(card.id)) continue
    const deck = buildSubjectDeck(card.subject, card.deckId)
    if (!knownDecks.has(deck.id)) knownDecks.set(deck.id, deck)
    flashcards.set(card.id, { ...card, deckId: deck.id })
  }

  return { flashcardDecks: [...knownDecks.values()], flashcards: [...flashcards.values()] }
}

export function mergeLegacyFlashcardDecks(library: FlashcardLibrary, legacyDecks: readonly LegacyDeck[]): FlashcardLibrary {
  const decks = new Map(library.flashcardDecks.map((deck) => [deck.id, deck]))
  const cards = new Map(library.flashcards.map((card) => [card.id, card]))

  for (const legacyDeck of legacyDecks) {
    if (!isFlashcardDeck(legacyDeck) || !Array.isArray(legacyDeck.cards)) continue
    const { id, title, subject, color } = legacyDeck
    const deckId = `legacy-deck:${id}`
    if (!decks.has(deckId)) decks.set(deckId, { id: deckId, title, subject, color })

    const identities = new Map<string, number>()
    for (const legacyCard of legacyDeck.cards) {
      if (!legacyCard || typeof legacyCard.id !== 'string' || typeof legacyCard.front !== 'string' ||
          typeof legacyCard.back !== 'string') continue
      const occurrence = identities.get(legacyCard.id) ?? 0
      identities.set(legacyCard.id, occurrence + 1)
      const cardId = `legacy-card:${JSON.stringify(occurrence ? [id, legacyCard.id, occurrence] : [id, legacyCard.id])}`
      if (cards.has(cardId)) continue

      const lastReviewedAt = legacyCard.lastReviewed
      const intervalDays = Math.min(45, Math.max(1, legacyCard.correctReviews))
      // Legacy decks had counters and a date, but no due date. Preserve the existing progress.
      const dueAt = lastReviewedAt && legacyCard.correctReviews >= 2
        ? lastReviewedAt + intervalDays * 86_400_000
        : 0
      cards.set(cardId, {
        id: cardId,
        deckId,
        front: legacyCard.front,
        back: legacyCard.back,
        subject,
        lastReviewedAt,
        intervalDays,
        dueAt,
        ease: 2,
        reviews: legacyCard.reviews,
        correctReviews: legacyCard.correctReviews,
        example: legacyCard.reviews === 0 && legacyCard.id === exampleCards.get(id),
      })
    }
  }

  return { flashcardDecks: [...decks.values()], flashcards: [...cards.values()] }
}

export function getDueFlashcards(cards: readonly Flashcard[], now: number) {
  return cards.filter((card) => !card.example && card.dueAt <= now).sort((first, second) => first.dueAt - second.dueAt)
}
