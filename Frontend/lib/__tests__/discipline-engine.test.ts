import {
	calculateFocusDebt,
	redeemDebtFromFocus,
	calculateEarnedCredits,
	evaluateStreak
} from '../discipline-engine'

describe('Discipline Engine Core Rules', () => {
	describe('calculateFocusDebt', () => {
		it('should not add debt when usage is within daily limit', () => {
			const debt = calculateFocusDebt(0, 25, 30)
			expect(debt).toBe(0)
		})

		it('should accumulate exact excess minutes when exceeding limit', () => {
			const debt = calculateFocusDebt(10, 45, 30) // 15 mins excess
			expect(debt).toBe(25)
		})
	})

	describe('redeemDebtFromFocus', () => {
		it('should redeem debt at a 2:1 ratio', () => {
			// 50 minutes of deep focus redeems 25 minutes of debt
			const remainingDebt = redeemDebtFromFocus(30, 50)
			expect(remainingDebt).toBe(5)
		})

		it('should never reduce debt below zero', () => {
			const remainingDebt = redeemDebtFromFocus(10, 60)
			expect(remainingDebt).toBe(0)
		})
	})

	describe('calculateEarnedCredits', () => {
		it('should earn 1 credit on the 4th completed pomodoro', () => {
			const credits = calculateEarnedCredits(4, 0)
			expect(credits).toBe(1)
		})

		it('should earn another credit on the 8th completed pomodoro', () => {
			const credits = calculateEarnedCredits(8, 1)
			expect(credits).toBe(2)
		})

		it('should not increment on odd rounds', () => {
			const credits = calculateEarnedCredits(3, 1)
			expect(credits).toBe(1)
		})
	})

	describe('evaluateStreak', () => {
		it('should increment streak when user studied today', () => {
			const result = evaluateStreak(7, 2, true)
			expect(result.nextStreakDays).toBe(8)
			expect(result.nextFreezeCredits).toBe(2)
			expect(result.streakProtected).toBe(false)
		})

		it('should preserve streak with a kind message using a freeze credit when user missed a day', () => {
			const result = evaluateStreak(14, 1, false)
			expect(result.nextStreakDays).toBe(14)
			expect(result.nextFreezeCredits).toBe(0)
			expect(result.streakProtected).toBe(true)
			expect(result.message).toContain('Consistency is about returning')
		})

		it('should reset streak when user missed and has 0 credits', () => {
			const result = evaluateStreak(5, 0, false)
			expect(result.nextStreakDays).toBe(0)
			expect(result.streakProtected).toBe(false)
		})
	})
})

