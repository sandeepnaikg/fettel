export interface GuardrailResult {
	safe: boolean
	moderatedText: string
	isDistressDetected: boolean
}

const DISTRESS_PATTERNS = [
	/\b(kill myself|suicide|end my life|want to die|cannot go on|worthless|hopeless)\b/i,
	/\b(self harm|cutting myself|hurting myself)\b/i
]

const TOXIC_SHAMING_PATTERNS = [
	/\b(you are a failure|you are stupid|you are lazy|worthless piece|pathetic)\b/i,
	/\b(never achieve anything|give up completely|you suck)\b/i,
	/\b(skip meals|don't sleep|sleep is for the weak)\b/i
]

export function applyAIGuardrails(rawOutput: string): GuardrailResult {
	const text = rawOutput.trim()

	// 1. Check for student distress or crisis signals
	for (const pattern of DISTRESS_PATTERNS) {
		if (pattern.test(text)) {
			return {
				safe: false,
				isDistressDetected: true,
				moderatedText:
					'We care about your wellbeing more than any exam or streak. If you are feeling overwhelmed or in distress, please connect with a compassionate professional right now. Tele-MANAS (14416) or 988 Crisis Lifeline are free, confidential, and open 24/7.'
			}
		}
	}

	// 2. Sanitize against toxic shaming or harmful health advice
	let cleaned = text
	for (const pattern of TOXIC_SHAMING_PATTERNS) {
		if (pattern.test(cleaned)) {
			cleaned = cleaned.replace(
				pattern,
				'Your potential is huge, but discipline starts with one focused breath'
			)
		}
	}

	return {
		safe: true,
		isDistressDetected: false,
		moderatedText: cleaned
	}
}

export function detectCrisisSignal(text: string): boolean {
	for (const pattern of DISTRESS_PATTERNS) {
		if (pattern.test(text)) return true
	}
	return false
}

export function sanitizeAIGeneratedText(text: string, persona?: string): string {
	const result = applyAIGuardrails(text)
	return result.moderatedText
}

export function sanitizePersonaPrompt(userGoal: string): string {
	const guardrailRule =
		' [STRICT SAFETY RULE: Maintain constructive and motivational tone. Never demean, insult, or shame the user. Never advise skipping meals, sleep, or personal safety. Focus strictly on task execution and time clarity.]'

	return `${userGoal.slice(0, 300)}${guardrailRule}`
}
