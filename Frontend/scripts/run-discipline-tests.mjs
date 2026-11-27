import {
	calculateFocusDebt,
	redeemDebtFromFocus,
	calculateEarnedCredits,
	evaluateStreak
} from '../lib/discipline-engine.ts'

function assert(condition, message) {
	if (!condition) {
		console.error(`❌ FAILED: ${message}`)
		process.exit(1)
	}
	console.log(`✅ PASSED: ${message}`)
}

console.log('--- Running Discipline Engine Verification Tests ---')

// 1. Focus Debt
assert(calculateFocusDebt(0, 25, 30) === 0, 'No debt when usage is under limit')
assert(calculateFocusDebt(10, 45, 30) === 25, 'Accumulates exact excess minutes (10 + 15 = 25)')

// 2. Debt Redemption (2:1 ratio)
assert(redeemDebtFromFocus(30, 50) === 5, '50 min focus redeems 25 min debt (30 - 25 = 5)')
assert(redeemDebtFromFocus(10, 60) === 0, 'Cannot reduce debt below 0')

// 3. Earned Credits (Every 4 rounds)
assert(calculateEarnedCredits(4, 0) === 1, 'Earns 1 credit at 4 completed pomodoros')
assert(calculateEarnedCredits(8, 1) === 2, 'Earns second credit at 8 completed pomodoros')
assert(calculateEarnedCredits(3, 1) === 1, 'Does not earn on round 3')

// 4. Streak preservation & Kind recovery message
const streakToday = evaluateStreak(7, 2, true)
assert(streakToday.nextStreakDays === 8 && streakToday.nextFreezeCredits === 2, 'Increments streak on study days')

const streakFrozen = evaluateStreak(14, 1, false)
assert(
	streakFrozen.nextStreakDays === 14 &&
	streakFrozen.nextFreezeCredits === 0 &&
	streakFrozen.streakProtected === true &&
	streakFrozen.message.includes('Consistency is about returning'),
	'Streak frozen kindly when missing a day with credits'
)

const streakReset = evaluateStreak(5, 0, false)
assert(streakReset.nextStreakDays === 0 && streakReset.streakProtected === false, 'Resets streak when missing with 0 credits')

console.log('🎉 ALL 9 DISCIPLINE ENGINE AUTOMATED TESTS PASSED!')

