const assert = require('node:assert/strict')
const { test } = require('node:test')
const { reviewRecommendation, reviewTopic } = require('../lib/review-recap.ts')

test('identifies an exact lesson topic in a card before broader deck metadata', () => {
  assert.equal(
    reviewTopic('What moves during osmosis?', ['AQA GCSE Biology'], ['Osmosis', 'Cell Structure']),
    'Osmosis',
  )
  assert.equal(reviewTopic('What causes photosynthesis?', ['Biology'], ['Synthesis']), 'Biology')
  assert.equal(reviewTopic('Name one cell organelle.', ['General revision'], []), undefined)
})

test('recommends the topic the learner found hardest and prioritises a missed prompt', () => {
  const reviews = [
    { id: 'a', topic: 'Osmosis', prompt: 'Describe the membrane.', grade: 'hard' },
    { id: 'b', topic: 'osmosis', prompt: 'Which way does water move?', grade: 'again' },
    { id: 'c', topic: 'Cell Structure', prompt: 'Where is DNA stored?', grade: 'again' },
    { id: 'd', topic: 'Cell Structure', prompt: 'What do ribosomes do?', grade: 'easy' },
  ]
  assert.deepEqual(reviewRecommendation(reviews), {
    topic: 'Osmosis', prompt: 'Which way does water move?', again: 1, hard: 1,
  })
})

test('uses a real missed prompt when no topic exists and leaves an all-recalled session neutral', () => {
  const prompt = 'Can you explain this without your notes?'
  assert.deepEqual(reviewRecommendation([{ id: 'a', prompt, grade: 'hard' }]), {
    topic: undefined, prompt, again: 0, hard: 1,
  })
  assert.equal(reviewRecommendation([{ id: 'a', prompt, grade: 'good' }]), undefined)
})
