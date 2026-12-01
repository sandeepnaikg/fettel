import { getItemAsync, setItemAsync, STORAGE_KEY_ANALYTICS } from '@/constants/storage'

export type AnalyticsEventType =
	| 'session_started'
	| 'session_completed'
	| 'session_paused'
	| 'session_resumed'
	| 'block_triggered'
	| 'emergency_unlock_used'
	| 'recovery_used'
	| 'streak_extended'
	| 'streak_reset'
	| 'task_created'
	| 'task_completed'
	| 'flashcard_reviewed'
	| 'revision_challenge_started'
	| 'revision_challenge_completed'
	| 'onboarding_completed'
	| 'rating_submitted'
	| 'dnd_guided'

export interface AnalyticsEvent {
	id: string
	type: AnalyticsEventType
	timestamp: number
	metadata?: Record<string, unknown>
}

const MAX_EVENTS_STORED = 200
let pendingWrite = Promise.resolve()

export function logEvent(type: AnalyticsEventType, metadata?: Record<string, unknown>): Promise<void> {
	const timestamp = Date.now()
	const newEvent: AnalyticsEvent = {
		id: `ev-${timestamp}-${Math.random().toString(36).slice(2, 6)}`,
		type,
		timestamp,
		metadata,
	}
	pendingWrite = pendingWrite.then(async () => {
		const raw = await getItemAsync(STORAGE_KEY_ANALYTICS)
		const list: AnalyticsEvent[] = raw ? JSON.parse(raw) : []
		const trimmed = [...list, newEvent].slice(-MAX_EVENTS_STORED)
		await setItemAsync(STORAGE_KEY_ANALYTICS, JSON.stringify(trimmed))
		if (__DEV__) console.log(`[Analytics] ${type}`, metadata ?? '')
	}).catch((error) => {
		console.warn('Failed to log analytics event:', error)
	})
	return pendingWrite
}

export async function getRecentEvents(): Promise<AnalyticsEvent[]> {
	try {
		await pendingWrite
		const raw = await getItemAsync(STORAGE_KEY_ANALYTICS)
		return raw ? JSON.parse(raw) : []
	} catch {
		return []
	}
}

export async function getEventCounts(): Promise<Record<AnalyticsEventType, number>> {
	const events = await getRecentEvents()
	const counts: Partial<Record<AnalyticsEventType, number>> = {}
	for (const ev of events) {
		counts[ev.type] = (counts[ev.type] || 0) + 1
	}
	return counts as Record<AnalyticsEventType, number>
}

