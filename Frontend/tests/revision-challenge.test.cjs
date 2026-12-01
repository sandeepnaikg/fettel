const assert = require('node:assert/strict')
const { test } = require('node:test')
const { cellStructureChallenge, getRevisionChallengeLink } = require('../constants/revision-challenge.ts')

test('the curated challenge includes three cards and one answerable practice question', () => {
  assert.equal(cellStructureChallenge.cards.length, 3)
  assert.equal(new Set(cellStructureChallenge.cards.map((card) => card.front)).size, 3)
  assert.equal(cellStructureChallenge.practice.options[cellStructureChallenge.practice.correctIndex], 'Mitochondria')
  assert.equal(cellStructureChallenge.durationMinutes, 5)
})

test('sharing sends the canonical public activity URL and removes private URL state', () => {
  assert.equal(
    getRevisionChallengeLink('https://revision.example.com/study/?draft=private#answer', undefined),
    'https://revision.example.com/study/revision-challenge',
  )
  assert.equal(
    getRevisionChallengeLink(undefined, 'https://revision.example.com'),
    'https://revision.example.com/revision-challenge',
  )
  assert.equal(getRevisionChallengeLink('https://user:secret@revision.example.com', undefined), null)
  assert.equal(getRevisionChallengeLink('http://revision.example.com', undefined), null)
  assert.equal(getRevisionChallengeLink('sagemode://revision-challenge', undefined), null)
})
