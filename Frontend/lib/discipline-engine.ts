export interface DisciplineState {
	streakDays: number
	freezeCredits: number
	focusDebtMinutes: number
	completedPomodorosToday: number
}

/**
 * Calculates updated focus debt when an app exceeds its daily limit.
 */
export function calculateFocusDebt(currentDebt: number, usageMinutes: number, dailyLimitMinutes: number): number {
	const excess = Math.max(0, usageMinutes - dailyLimitMinutes)
	return currentDebt + excess
}

/**
 * Focus sessions redeem focus debt at a 2:1 ratio (2 mins of focus pays off 1 min of debt).
 */
export function redeemDebtFromFocus(currentDebt: number, focusedMinutes: number): number {
	const debtPaidOff = Math.floor(focusedMinutes / 2)
	return Math.max(0, currentDebt - debtPaidOff)
}

/**
 * Rewards 1 streak freeze / recovery credit for every 4 completed Pomodoros.
 */
export function calculateEarnedCredits(completedPomodoros: number, previousCredits: number): number {
	if (completedPomodoros > 0 && completedPomodoros % 4 === 0) {
		return previousCredits + 1
	}
	return previousCredits
}

export interface StreakEvaluationResult {
	nextStreakDays: number
	nextFreezeCredits: number
	streakProtected: boolean
	message: string
}

/**
 * Evaluates day transition for streak preservation.
 * If user studied today, streak increments.
 * If user missed today but has freeze credits, credit is consumed and streak is preserved with a kind message.
 * If user missed and has 0 credits, streak resets.
 */
export function evaluateStreak(
	currentStreak: number,
	availableFreezeCredits: number,
	hasStudiedToday: boolean
): StreakEvaluationResult {
	if (hasStudiedToday) {
		return {
			nextStreakDays: currentStreak + 1,
			nextFreezeCredits: availableFreezeCredits,
			streakProtected: false,
			message: `Incredible momentum! You have reached a ${currentStreak + 1}-day focus streak.`
		}
	}

	if (availableFreezeCredits > 0) {
		return {
			nextStreakDays: currentStreak,
			nextFreezeCredits: availableFreezeCredits - 1,
			streakProtected: true,
			message:
				'Consistency is about returning, not perfection. A recovery credit gently held your streak safe for today. Rest up and restart when you are ready.'
		}
	}

	return {
		nextStreakDays: 0,
		nextFreezeCredits: 0,
		streakProtected: false,
		message: 'Your streak reset. Every master started anew. Take a deep breath and begin your next streak today.'
	}
}

