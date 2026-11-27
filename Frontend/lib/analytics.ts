import { getItemAsync, setItemAsync } from '@/constants/storage'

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
	| 'onboarding_completed'
	| 'rating_submitted'
	| 'dnd_guided'

export interface AnalyticsEvent {
	id: string
	type: AnalyticsEventType
	timestamp: number
	metadata?: Record<string, any>
}

const STORAGE_KEY_ANALYTICS = 'app_analytics_events'
const MAX_EVENTS_STORED = 200

export async function logEvent(type: AnalyticsEventType, metadata?: Record<string, any>): Promise<void> {
	try {
		const newEvent: AnalyticsEvent = {
			id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			type,
			timestamp: Date.now(),
			metadata
		}

		if (__DEV__) {
			console.log(`[Analytics] ${type}`, metadata ?? '')
		}

		const raw = await getItemAsync(STORAGE_KEY_ANALYTICS)
		const list: AnalyticsEvent[] = raw ? JSON.parse(raw) : []
		list.push(newEvent)

		// Keep only last MAX_EVENTS_STORED events locally
		const trimmed = list.slice(-MAX_EVENTS_STORED)
		await setItemAsync(STORAGE_KEY_ANALYTICS, JSON.stringify(trimmed))
	} catch (e) {
		console.warn('Failed to log analytics event:', e)
	}
}

export async function getRecentEvents(): Promise<AnalyticsEvent[]> {
	try {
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

