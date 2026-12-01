const { test } = require('node:test')
const assert = require('node:assert/strict')
const { cardsFromNotes, parsePlannerModelOutput, readPlannerStudyCards, samePlannerCardSource, studyEvidenceLabel, studyTopicsFromText } = require('../lib/study-card-drafts.ts')

test('identifies timetable topics without copying the times into the topic names', () => {
  assert.deepEqual(studyTopicsFromText('Monday 09:30 — Cell structure\nThu, 18:30 - Osmosis\nThursday 19:30, Osmosis', '', true), [
    'Cell structure', 'Osmosis',
  ])
})

test('keeps the source note with a basic study card', () => {
  const [card] = cardsFromNotes('ATP: energy carrier', 'AQA GCSE Biology')
  assert.equal(card.subject, 'AQA GCSE Biology')
  assert.deepEqual(card.evidence, { source: 'notes', excerpt: 'ATP: energy carrier' })
  assert.equal(studyEvidenceLabel({ source: 'pdf', page: 2, excerpt: 'A source fact.' }), 'PDF · page 2')
})

test('planner cards require a quote from the notes and drop duplicate questions', () => {
  const notes = 'Osmosis is the net movement of water.\nWater crosses a partially permeable membrane.'
  const cards = readPlannerStudyCards([
    ['What moves during osmosis?', 'Water', 'recall', 'Osmosis is the net movement of water.'],
    ['WHAT MOVES DURING OSMOSIS', 'Water', 'recall', 'Osmosis is the net movement of water.'],
    ['How does water cross?', 'Through a partially permeable membrane', 'concept', 'Water crosses freely in every direction.'],
    ['What role does a membrane play in osmosis?', 'Water crosses through it', 'concept', 'Water crosses a partially permeable membrane.'],
  ], 'Biology', notes)
  assert.equal(cards.length, 2)
  assert.equal(cards[0].evidence.excerpt, 'Osmosis is the net movement of water.')
  assert.equal(cards[1].kind, 'concept')
})

test('planner keeps completed steps and card rows when the model response is cut short', () => {
  const result = parsePlannerModelOutput('{"steps":["Read the notes","Draw a diagram","Check the diagram"],"topic":"Osmosis","subject":"Biology","cards":[["What moves during osmosis?","Water","recall",""],["What is a partially permeable')
  assert.deepEqual(result, {
    steps: ['Read the notes', 'Draw a diagram', 'Check the diagram'], topic: 'Osmosis', subject: 'Biology',
    cards: [['What moves during osmosis?', 'Water', 'recall', '']],
  })
})

test('a literal answer in the supplied notes can itself serve as an excerpt', () => {
  const [card] = readPlannerStudyCards([
    ['What happens in a dilute solution?', 'Water enters plant cells and makes them turgid.', 'application', ''],
  ], 'Biology', 'In a dilute solution, water enters plant cells and makes them turgid.')
  assert.equal(card.evidence.excerpt, 'water enters plant cells and makes them turgid.')
})

test('topic-based planner practice is marked and does not claim an excerpt', () => {
  const [card] = readPlannerStudyCards([
    ['What does chlorophyll absorb?', 'Light energy', 'recall', 'Invented citation'],
  ], 'Biology')
  assert.equal(card.origin, 'ai-topic')
  assert.equal(card.evidence, undefined)
})

test('the planner reuses a saved source while allowing updated notes', () => {
  const batch = { title: 'Cell structure', topic: 'Cell structure', content: 'ATP carries energy.', source: 'notes', cards: [] }
  assert.equal(samePlannerCardSource(batch, { title: 'CELL STRUCTURE', content: 'ATP\n carries energy.', plannerSource: 'notes' }), true)
  assert.equal(samePlannerCardSource(batch, { title: 'Cell structure', content: 'ATP carries energy. The nucleus contains DNA.', plannerSource: 'notes' }), false)
  assert.equal(samePlannerCardSource(batch, { title: 'Cell structure', content: batch.content, plannerSource: 'lesson' }), false)
})
