import type { ReviewGrade } from './spaced-review'

export interface ReviewedCard {
  id: string
  grade: ReviewGrade
  prompt: string
  topic?: string
}

const words = (value: string) => value.toLocaleLowerCase('en-GB').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function reviewTopic(
  prompt: string,
  labels: readonly (string | undefined)[],
  knownTopics: readonly string[],
): string | undefined {
  const names = labels.filter((label): label is string => !!label?.trim()).map((label) => label.trim())
  const titles = knownTopics.map((topic) => ({ topic, key: words(topic) })).filter(({ key }) => key)

  for (const text of [prompt, ...names]) {
    const term = ` ${words(text)} `
    const match = titles.filter(({ key }) => term.includes(` ${key} `))
      .sort((first, second) => second.key.length - first.key.length)[0]
    if (match) return match.topic
  }

  return names.find((label) => !/^(general(?: study| revision)?|study notes|flashcards|untitled)$/i.test(label))
}

export function reviewRecommendation(reviews: readonly ReviewedCard[]) {
  const entries = new Map<string, { topic?: string; prompt: string; again: number; hard: number }>()

  for (const { topic, prompt, grade } of reviews) {
    if (grade !== 'again' && grade !== 'hard') continue
    const key = topic ? words(topic) : ''
    const entry = entries.get(key) ?? { topic, prompt, again: 0, hard: 0 }
    if (grade === 'again' && entry.again === 0) entry.prompt = prompt
    entry[grade] += 1
    entries.set(key, entry)
  }

  return [...entries.values()].sort((first, second) =>
    (2 * second.again + second.hard) - (2 * first.again + first.hard) || second.again - first.again,
  )[0]
}
