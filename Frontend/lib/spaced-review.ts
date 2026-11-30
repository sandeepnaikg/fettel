export const reviewGrades = ['again', 'hard', 'good', 'easy'] as const
export type ReviewGrade = (typeof reviewGrades)[number]

const dayMs = 86_400_000
const bounds = (value: number, lower: number, upper: number) => Math.min(upper, Math.max(lower, value))

export function scheduleReview(card: { intervalDays: number; ease: number }, grade: ReviewGrade, now: number) {
  const settings = {
    again: { multiplier: 0, easeChange: -0.2 },
    hard: { multiplier: 1.2, easeChange: -0.12 },
    good: { multiplier: card.ease, easeChange: 0.1 },
    easy: { multiplier: card.ease * 1.5, easeChange: 0.15 },
  }[grade]
  const intervalDays = bounds(Math.round(card.intervalDays * settings.multiplier), 1, 45)
  return {
    intervalDays,
    ease: bounds(card.ease + settings.easeChange, 1.3, 2.8),
    dueAt: now + (grade === 'again' ? 10 * 60_000 : intervalDays * dayMs),
  }
}
