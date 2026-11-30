const { test } = require('node:test')
const assert = require('node:assert/strict')
const { capFocusDebt, focusDebtBalance, repayFocusDebt, addedUsageDebt, countRevisionStreak } = require('../lib/revision-progress.ts')
const { scheduleReview } = require('../lib/spaced-review.ts')
const { daysUntilStudyDate } = require('../lib/study-dates.ts')
const { cardsFromNotes } = require('../lib/study-card-drafts.ts')

test('caps accumulated debt and repays only the minutes studied', () => {
  const apps = capFocusDebt([{ focusDebtMinutes: 110 }, { focusDebtMinutes: 60 }])
  assert.deepEqual(apps.map(({ focusDebtMinutes }) => focusDebtMinutes), [110, 10])
  assert.equal(focusDebtBalance(repayFocusDebt(apps, 30)), 90)
  assert.equal(focusDebtBalance(repayFocusDebt(apps, 200)), 0)
  assert.equal(addedUsageDebt(25, 29, 20), 8)
  assert.equal(addedUsageDebt(18, 23, 20), 6)
})

test('keeps yesterday’s streak until today ends and stops at a missing day', () => {
  const history = [
    { date: '2026-11-29', sessions: 0 },
    { date: '2026-11-28', sessions: 1 },
    { date: '2026-11-27', sessions: 1 },
    { date: '2026-11-25', sessions: 1 },
  ]
  assert.equal(countRevisionStreak(history, '2026-11-29'), 2)
  assert.equal(countRevisionStreak(history, '2026-11-30'), 0)
  assert.equal(countRevisionStreak([...history, { date: '2026-11-29', sessions: 1 }], '2026-11-29'), 3)
})

test('counts calendar dates without shifting the exam day', () => {
  const today = new Date(2026, 10, 30, 16)
  assert.equal(daysUntilStudyDate('2026-11-30', today), 0)
  assert.equal(daysUntilStudyDate('2026-12-01', today), 1)
  assert.equal(daysUntilStudyDate('2026-02-30', today), null)
})

test('schedules spaced reviews by recall difficulty', () => {
  const card = { intervalDays: 5, ease: 2 }
  const now = 1_800_000_000_000
  const grades = ['again', 'hard', 'good', 'easy'].map((grade) => scheduleReview(card, grade, now))
  assert.equal(grades[0].dueAt, now + 600_000)
  assert.deepEqual(grades.slice(1).map(({ intervalDays }) => intervalDays), [6, 10, 15])
  assert.equal(scheduleReview({ intervalDays: 45, ease: 2.8 }, 'easy', now).intervalDays, 45)
})

test('makes short study cards without exposing the answer in the question', () => {
  const note = 'ATP: energy carrier\n2+2=4\nQ: What is osmosis?\nA: Movement of water.'
  const cards = cardsFromNotes(note)
  assert.equal(cards.length, 3)
  assert.equal(cards[0].back, 'energy carrier')
  assert(!cards[0].front.includes(cards[0].back))
  assert.equal(cards[1].back, '4')
  assert.equal(cards[2].front, 'What is osmosis?')
})
