import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import {
	STORAGE_KEY_APPS,
	STORAGE_KEY_PERSONA,
	STORAGE_KEY_SESSIONS,
	STORAGE_KEY_TASKS,
	STORAGE_KEY_USER_PROFILE,
	STORAGE_KEY_GLOBAL_SHIELD,
	STORAGE_KEY_THEME_MODE,
	STORAGE_KEY_NOTIF_SCHEDULE,
	STORAGE_KEY_PERMISSIONS,
	STORAGE_KEY_TUTORIAL_SEEN,
	STORAGE_KEY_LAST_SYNC,
	STORAGE_KEY_ACHIEVEMENTS,
	STORAGE_KEY_EXAMS,
	STORAGE_KEY_DECKS,
	STORAGE_KEY_PARTNERS,
	STORAGE_KEY_WELLBEING,
	getItemAsync,
	setItemAsync,
	deleteItemAsync
} from '@/constants/storage'

export type PersonaType = 'Mom' | 'Drill Sergeant' | 'Toxic Boss' | 'Stoic Sensei'

export interface Subtask {
	id: string
	title: string
	completed: boolean
}

export interface Task {
	id: string
	title: string
	priority: string
	durationMinutes: number
	isCompleted: boolean
	createdAt: number
	completedAt?: number
	breakdownSteps?: string[]
	notes?: string
	source?: 'manual' | 'ai'
	dueDate?: string // YYYY-MM-DD
	scheduledTime?: string // e.g. "09:00 AM"
	subtasks?: Subtask[]
	subject?: string
}

interface AddTaskOptions {
	breakdownSteps?: string[]
	notes?: string
	source?: 'manual' | 'ai'
	dueDate?: string
	scheduledTime?: string
	subtasks?: Subtask[]
	subject?: string
}

export interface AppType {
	id: string
	name: string
	locked: boolean
	icon: string
	dailyLimitMinutes: number
	todayUsageMinutes: number
	usageHistory: number[]
	focusDebtMinutes: number
	usageDate: string // 'YYYY-MM-DD'
}

export interface DaySession {
	date: string // 'YYYY-MM-DD'
	minutes: number
	sessions: number
	moodRatings: string[]
}

interface TimerState {
	isRunning: boolean
	startedAt: number | null
	elapsed: number
	totalMs: number
}

export interface UserProfile {
	name: string
	email: string
	isGuest: boolean
	examType: string
	goals: string
	wakeTime: string
	avatar: string
}

export interface PermissionsState {
	notifications: boolean
	usageAccess: boolean
	overlay: boolean
	microphone: boolean
}

export interface NotificationSchedule {
	reminderHour: number
	reminderMinute: number
	quietHoursEnabled: boolean
	quietHoursStart: string
	quietHoursEnd: string
}

export interface BadgeItem {
	id: string
	title: string
	desc: string
	icon: string
	unlocked: boolean
	progress: number
	maxProgress: number
}

export interface QuestItem {
	id: string
	title: string
	xpReward: number
	completed: boolean
	progress: number
	total: number
}

export interface ChapterItem {
	id: string
	title: string
	completed: boolean
}

export interface ExamSubject {
	id: string
	name: string
	icon: string
	chapters: ChapterItem[]
}

export interface ExamTracker {
	examName: string
	examDate: string
	targetScore: string
	subjects: ExamSubject[]
}

export interface CardItem {
	id: string
	front: string
	back: string
	correctReviews: number
	reviews: number
	lastReviewed?: number
}

export interface FlashcardDeckItem {
	id: string
	title: string
	subject: string
	color: string
	cards: CardItem[]
}

export interface AccountabilityPartnerItem {
	id: string
	name: string
	avatar: string
	status: 'focusing' | 'online' | 'idle'
	currentTask: string
	streak: number
	sharedMinutesToday: number
	isPending: boolean
}

export interface WindDownItem {
	id: string
	title: string
	done: boolean
}

export interface WellbeingData {
	sleepTargetHours: number
	actualSleepHours: number
	windDownRoutine: WindDownItem[]
	breathingMinutesToday: number
}

interface AppContextData {
	persona: PersonaType
	setPersona: (p: PersonaType) => void
	tasks: Task[]
	addTask: (title: string, priority: string, durationMinutes?: number, options?: AddTaskOptions) => void
	completeTask: (id: string) => void
	toggleTaskCompletion: (id: string) => void
	deleteTask: (id: string) => void
	editTask: (
		id: string,
		title: string,
		priority: string,
		durationMinutes: number,
		options?: AddTaskOptions
	) => void
	activeTaskId: string | null
	setActiveTaskId: (id: string | null) => void
	nuclearMode: boolean
	setNuclearMode: (m: boolean) => void
	blockedApps: AppType[]
	toggleAppLock: (id: string) => void
	updateAppDailyLimit: (id: string, minutes: number) => void
	logAppUsage: (id: string, minutes: number) => void
	daysConsecutive: number
	sessionHistory: DaySession[]
	recordSession: (minutes: number) => void
	logMood: (mood: string) => void
	timer: TimerState
	startTimer: (totalMs: number) => void
	resumeTimer: () => void
	pauseTimer: () => void
	resetTimer: (totalMs: number) => void
	logout: () => void

	// Phase 2, 3, 4 extensions & settings
	userProfile: UserProfile
	updateUserProfile: (profile: Partial<UserProfile>) => void
	deleteAccount: () => Promise<void>
	globalShieldEnabled: boolean
	setGlobalShieldEnabled: (enabled: boolean) => void
	themeMode: 'light' | 'dark' | 'system'
	setThemeMode: (mode: 'light' | 'dark' | 'system') => void
	notificationSchedule: NotificationSchedule
	updateNotificationSchedule: (schedule: Partial<NotificationSchedule>) => void
	permissions: PermissionsState
	updatePermission: (key: keyof PermissionsState, granted: boolean) => void
	tutorialOverlayVisible: boolean
	showTutorial: () => void
	dismissTutorial: () => void
	lastSyncTime: number | null
	syncStatus: 'idle' | 'syncing' | 'synced' | 'error'
	triggerSync: () => Promise<void>
	exportData: () => string
	importData: (jsonStr: string) => Promise<boolean>
	xp: number
	level: number
	badges: BadgeItem[]
	quests: QuestItem[]
	addXp: (amount: number) => void
	examTracker: ExamTracker
	updateExamInfo: (examName: string, examDate: string, targetScore: string) => void
	addExamSubject: (name: string, icon?: string) => void
	toggleChapterCompletion: (subjectId: string, chapterId: string) => void
	addChapter: (subjectId: string, title: string) => void
	decks: FlashcardDeckItem[]
	addDeck: (title: string, subject: string, color?: string) => void
	addCardToDeck: (deckId: string, front: string, back: string) => void
	reviewDeckCard: (deckId: string, cardId: string, isCorrect: boolean) => void
	partners: AccountabilityPartnerItem[]
	invitePartner: (nameOrCode: string) => void
	acceptPartner: (id: string) => void
	nudgePartner: (id: string) => void
	wellbeing: WellbeingData
	toggleWindDownItem: (id: string) => void
	logBreathingSession: (minutes: number) => void
	setSleepTarget: (target: number, actual: number) => void
	toggleSubtaskCompletion: (taskId: string, subtaskId: string) => void
	addSubtask: (taskId: string, title: string) => void
	setTaskSchedule: (taskId: string, dueDate?: string, scheduledTime?: string, subject?: string) => void
	resetStreak: () => Promise<void>
	clearAllLocalData: () => Promise<void>
}

const AppContext = createContext<AppContextData>({} as AppContextData)

function todayStr() {
	return new Date().toISOString().slice(0, 10)
}

const MIN_APP_LIMIT_MINUTES = 15
const MAX_APP_LIMIT_MINUTES = 8 * 60
const MAX_TRACKED_USAGE_MINUTES = 14 * 60
const USAGE_HISTORY_DAYS = 7

const DEFAULT_APPS: AppType[] = [
	{
		id: 'a1',
		name: 'Instagram',
		locked: true,
		icon: 'logo-instagram',
		dailyLimitMinutes: 90,
		todayUsageMinutes: 42,
		usageHistory: [78, 74, 69, 55, 48, 44, 42],
		focusDebtMinutes: 0,
		usageDate: todayStr()
	},
	{
		id: 'a2',
		name: 'TikTok',
		locked: true,
		icon: 'logo-tiktok',
		dailyLimitMinutes: 75,
		todayUsageMinutes: 53,
		usageHistory: [72, 68, 64, 59, 57, 55, 53],
		focusDebtMinutes: 0,
		usageDate: todayStr()
	},
	{
		id: 'a3',
		name: 'YouTube',
		locked: true,
		icon: 'logo-youtube',
		dailyLimitMinutes: 120,
		todayUsageMinutes: 61,
		usageHistory: [130, 116, 102, 88, 80, 74, 61],
		focusDebtMinutes: 8,
		usageDate: todayStr()
	},
	{
		id: 'a4',
		name: 'Messages',
		locked: false,
		icon: 'chatbubbles',
		dailyLimitMinutes: 60,
		todayUsageMinutes: 19,
		usageHistory: [32, 28, 25, 24, 22, 20, 19],
		focusDebtMinutes: 0,
		usageDate: todayStr()
	}
]

const DEFAULT_PROFILE: UserProfile = {
	name: 'Alex Chen',
	email: 'alex.chen@study.org',
	isGuest: false,
	examType: 'UPSC / Competitive Exams',
	goals: 'Achieve 6 hours of pure deep work every day & zero distraction relapse',
	wakeTime: '06:00 AM',
	avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'
}

const DEFAULT_PERMISSIONS: PermissionsState = {
	notifications: true,
	usageAccess: true,
	overlay: true,
	microphone: false
}

const DEFAULT_NOTIF_SCHEDULE: NotificationSchedule = {
	reminderHour: 8,
	reminderMinute: 30,
	quietHoursEnabled: true,
	quietHoursStart: '22:00',
	quietHoursEnd: '06:00'
}

const DEFAULT_BADGES: BadgeItem[] = [
	{ id: 'b1', title: 'First Spark', desc: 'Completed your first focus session', icon: 'flash', unlocked: true, progress: 1, maxProgress: 1 },
	{ id: 'b2', title: 'Unbreakable', desc: 'Hold a 3-day consecutive focus streak', icon: 'flame', unlocked: true, progress: 3, maxProgress: 3 },
	{ id: 'b3', title: 'Deep Sage', desc: 'Accumulate 10 hours of focused study', icon: 'shield-checkmark', unlocked: false, progress: 6, maxProgress: 10 },
	{ id: 'b4', title: 'Shield Master', desc: 'Deflect 50 distracting app opens', icon: 'lock-closed', unlocked: true, progress: 50, maxProgress: 50 },
	{ id: 'b5', title: 'Revision Hero', desc: 'Review 50 study flashcards on time', icon: 'school', unlocked: false, progress: 28, maxProgress: 50 },
	{ id: 'b6', title: 'Night Sentinel', desc: 'Finish all daily planned tasks before 9 PM', icon: 'moon', unlocked: false, progress: 2, maxProgress: 5 }
]

const DEFAULT_QUESTS: QuestItem[] = [
	{ id: 'q1', title: 'Complete 3 Pomodoro sessions today', xpReward: 150, completed: false, progress: 1, total: 3 },
	{ id: 'q2', title: 'Zero distraction opens for 2 hours', xpReward: 100, completed: true, progress: 2, total: 2 },
	{ id: 'q3', title: 'Review 10 flashcard concepts', xpReward: 120, completed: false, progress: 6, total: 10 },
	{ id: 'q4', title: 'Practice 5-min Box Breathing', xpReward: 80, completed: false, progress: 0, total: 1 }
]

const DEFAULT_EXAM_TRACKER: ExamTracker = {
	examName: 'UPSC Civil Services Prelims',
	examDate: '2026-05-24',
	targetScore: '125+ / 200',
	subjects: [
		{
			id: 's1',
			name: 'Indian Polity & Governance',
			icon: 'book',
			chapters: [
				{ id: 'c1', title: 'Constitutional Framework & Preamble', completed: true },
				{ id: 'c2', title: 'Fundamental Rights & Duties', completed: true },
				{ id: 'c3', title: 'Directive Principles of State Policy', completed: false },
				{ id: 'c4', title: 'Parliament & State Legislature', completed: false },
				{ id: 'c5', title: 'Supreme Court & Judicial Review', completed: false }
			]
		},
		{
			id: 's2',
			name: 'Modern Indian History',
			icon: 'time',
			chapters: [
				{ id: 'c6', title: 'Advent of Europeans & British Rule', completed: true },
				{ id: 'c7', title: 'Revolt of 1857 & Early Resistance', completed: true },
				{ id: 'c8', title: 'Indian National Movement (1885-1919)', completed: true },
				{ id: 'c9', title: 'Gandhian Era & Mass Mobilization', completed: false },
				{ id: 'c10', title: 'Independence and Partition', completed: false }
			]
		},
		{
			id: 's3',
			name: 'Economics & Sustainable Dev',
			icon: 'trending-up',
			chapters: [
				{ id: 'c11', title: 'National Income Accounting & GDP', completed: true },
				{ id: 'c12', title: 'Monetary Policy & RBI Framework', completed: false },
				{ id: 'c13', title: 'Fiscal Policy, Budget & Tax Reforms', completed: false }
			]
		}
	]
}

const DEFAULT_DECKS: FlashcardDeckItem[] = [
	{
		id: 'd1',
		title: 'Polity Articles & Amendments',
		subject: 'Polity',
		color: '#2DBE8E',
		cards: [
			{ id: 'c1', front: 'Article 21 guarantees what right?', back: 'Right to Life and Personal Liberty.', correctReviews: 4, reviews: 4 },
			{ id: 'c2', front: 'Which amendment introduced GST in India?', back: '101st Constitutional Amendment Act, 2016.', correctReviews: 3, reviews: 4 },
			{ id: 'c3', front: 'What is the writ of Habeas Corpus?', back: 'To produce the body of an unlawfully detained person.', correctReviews: 2, reviews: 3 }
		]
	},
	{
		id: 'd2',
		title: 'Economic Formulas & Curves',
		subject: 'Economics',
		color: '#6EC3D9',
		cards: [
			{ id: 'c4', front: 'What is the Phillips Curve relationship?', back: 'Inverse relationship between inflation and unemployment in the short run.', correctReviews: 2, reviews: 2 },
			{ id: 'c5', front: 'Define Repo Rate vs Reverse Repo Rate', back: 'Repo is rate at which RBI lends to commercial banks; Reverse Repo is rate at which RBI borrows.', correctReviews: 3, reviews: 3 }
		]
	},
	{
		id: 'd3',
		title: 'Science & Ecology Hotspots',
		subject: 'Ecology',
		color: '#F4A261',
		cards: [
			{ id: 'c6', front: 'Name the 4 Biodiversity Hotspots in India.', back: 'Himalayas, Indo-Burma, Western Ghats, and Sundaland.', correctReviews: 1, reviews: 2 }
		]
	}
]

const DEFAULT_PARTNERS: AccountabilityPartnerItem[] = [
	{
		id: 'p1',
		name: 'Aditi Sharma',
		avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&auto=format&fit=crop&q=80',
		status: 'focusing',
		currentTask: 'Polity Chapter 4 notes',
		streak: 14,
		sharedMinutesToday: 125,
		isPending: false
	},
	{
		id: 'p2',
		name: 'Rohan Verma',
		avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop&q=80',
		status: 'online',
		currentTask: 'Mock Test Analysis',
		streak: 9,
		sharedMinutesToday: 80,
		isPending: false
	},
	{
		id: 'p3',
		name: 'Kavita Nair',
		avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=160&auto=format&fit=crop&q=80',
		status: 'idle',
		currentTask: 'Pending partner request',
		streak: 0,
		sharedMinutesToday: 0,
		isPending: true
	}
]

const DEFAULT_WELLBEING: WellbeingData = {
	sleepTargetHours: 7.5,
	actualSleepHours: 7.0,
	breathingMinutesToday: 8,
	windDownRoutine: [
		{ id: 'w1', title: 'Put phone into grayscale / dock away from bed', done: true },
		{ id: 'w2', title: 'Review tomorrow’s top 3 priority tasks', done: true },
		{ id: 'w3', title: '5-minute Box Breathing / Mind decompression', done: false },
		{ id: 'w4', title: 'Sip warm water and dim all lights', done: false }
	]
}

function clamp(value: number, min: number, max: number) {
	return Math.min(max, Math.max(min, value))
}

function dayDiff(from: string, to: string) {
	const start = new Date(`${from}T00:00:00Z`)
	const end = new Date(`${to}T00:00:00Z`)
	if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
	return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000))
}

function normalizeUsageHistory(history: unknown, fallbackHistory: number[], todayUsageMinutes: number) {
	const safe = Array.isArray(history)
		? history
				.map((value) => clamp(Math.round(Number(value) || 0), 0, MAX_TRACKED_USAGE_MINUTES))
				.slice(-USAGE_HISTORY_DAYS)
		: fallbackHistory.slice(-USAGE_HISTORY_DAYS)

	while (safe.length < USAGE_HISTORY_DAYS) {
		safe.unshift(0)
	}

	safe[safe.length - 1] = clamp(todayUsageMinutes, 0, MAX_TRACKED_USAGE_MINUTES)
	return safe
}

function rollHistoryForward(history: number[], gap: number) {
	const safeGap = clamp(gap, 0, USAGE_HISTORY_DAYS)
	const next = [...history]
	for (let index = 0; index < safeGap; index += 1) {
		next.shift()
		next.push(0)
	}
	return next
}

function syncAppUsageWindow(app: Partial<AppType>, fallback: AppType, today: string) {
	const rawUsage = Number.isFinite(app.todayUsageMinutes)
		? Math.round(Number(app.todayUsageMinutes))
		: fallback.todayUsageMinutes
	const baseHistory = normalizeUsageHistory(
		app.usageHistory,
		fallback.usageHistory,
		app.usageDate === today ? rawUsage : 0
	)
	const gap = dayDiff(app.usageDate ?? today, today)
	const usageHistory = gap > 0 ? rollHistoryForward(baseHistory, gap) : baseHistory
	const todayUsageMinutes = clamp(gap > 0 ? 0 : rawUsage, 0, MAX_TRACKED_USAGE_MINUTES)
	usageHistory[usageHistory.length - 1] = todayUsageMinutes

	return {
		todayUsageMinutes,
		usageHistory
	}
}

function normalizeBlockedApps(apps: Partial<AppType>[]): AppType[] {
	const defaultsById = new Map(DEFAULT_APPS.map((app) => [app.id, app]))
	const today = todayStr()

	if (!Array.isArray(apps) || apps.length === 0) {
		return DEFAULT_APPS.map((app) => ({ ...app, usageDate: today }))
	}

	return apps.map((app, index) => {
		const fallback = defaultsById.get(app.id ?? '') ?? DEFAULT_APPS[index] ?? DEFAULT_APPS[0]
		const dailyLimitMinutes = clamp(
			Number.isFinite(app.dailyLimitMinutes)
				? Math.round(Number(app.dailyLimitMinutes))
				: fallback.dailyLimitMinutes,
			MIN_APP_LIMIT_MINUTES,
			MAX_APP_LIMIT_MINUTES
		)
		const { todayUsageMinutes, usageHistory } = syncAppUsageWindow(app, fallback, today)
		const overflowDebt = Math.max(todayUsageMinutes - dailyLimitMinutes, 0) * 2
		const savedDebt = Number.isFinite(app.focusDebtMinutes)
			? Math.round(Number(app.focusDebtMinutes))
			: fallback.focusDebtMinutes

		return {
			id: app.id ?? fallback.id,
			name: app.name ?? fallback.name,
			locked: typeof app.locked === 'boolean' ? app.locked : fallback.locked,
			icon: app.icon ?? fallback.icon,
			dailyLimitMinutes,
			todayUsageMinutes,
			usageHistory,
			focusDebtMinutes: clamp(Math.max(savedDebt, overflowDebt), 0, MAX_TRACKED_USAGE_MINUTES * 2),
			usageDate: today
		}
	})
}

function calcStreak(history: DaySession[]): number {
	if (history.length === 0) return 0
	const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date))
	const today = todayStr()
	let streak = 0
	let cursor = today
	for (const entry of sorted) {
		if (entry.date === cursor && entry.sessions > 0) {
			streak++
			const d = new Date(cursor)
			d.setDate(d.getDate() - 1)
			cursor = d.toISOString().slice(0, 10)
		} else {
			break
		}
	}
	return streak
}

async function loadJSON<T>(key: string, fallback: T): Promise<T> {
	try {
		const raw = await getItemAsync(key)
		if (raw) return JSON.parse(raw) as T
	} catch (_) {}
	return fallback
}

async function saveJSON(key: string, value: unknown) {
	try {
		await setItemAsync(key, JSON.stringify(value))
	} catch (_) {}
}

export function AppProvider({ children }: { children: ReactNode }) {
	const [persona, setPersonaState] = useState<PersonaType>('Mom')
	const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
	const [nuclearMode, setNuclearMode] = useState(false)
	const [tasks, setTasks] = useState<Task[]>([])
	const [blockedApps, setBlockedApps] = useState<AppType[]>(DEFAULT_APPS)
	const [sessionHistory, setSessionHistory] = useState<DaySession[]>([])
	const [loaded, setLoaded] = useState(false)

	// New states
	const [userProfile, setUserProfileState] = useState<UserProfile>(DEFAULT_PROFILE)
	const [globalShieldEnabled, setGlobalShieldEnabledState] = useState<boolean>(true)
	const [themeMode, setThemeModeState] = useState<'light' | 'dark' | 'system'>('light')
	const [notificationSchedule, setNotificationScheduleState] = useState<NotificationSchedule>(DEFAULT_NOTIF_SCHEDULE)
	const [permissions, setPermissionsState] = useState<PermissionsState>(DEFAULT_PERMISSIONS)
	const [tutorialOverlayVisible, setTutorialOverlayVisible] = useState<boolean>(false)
	const [lastSyncTime, setLastSyncTime] = useState<number | null>(Date.now() - 3600000 * 2)
	const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('synced')
	const [xp, setXp] = useState<number>(1450)
	const [badges, setBadges] = useState<BadgeItem[]>(DEFAULT_BADGES)
	const [quests, setQuests] = useState<QuestItem[]>(DEFAULT_QUESTS)
	const [examTracker, setExamTracker] = useState<ExamTracker>(DEFAULT_EXAM_TRACKER)
	const [decks, setDecks] = useState<FlashcardDeckItem[]>(DEFAULT_DECKS)
	const [partners, setPartners] = useState<AccountabilityPartnerItem[]>(DEFAULT_PARTNERS)
	const [wellbeing, setWellbeing] = useState<WellbeingData>(DEFAULT_WELLBEING)

	// Persistent timer state
	const [timer, setTimer] = useState<TimerState>({
		isRunning: false,
		startedAt: null,
		elapsed: 0,
		totalMs: 0
	})
	const timerInterval = useRef<ReturnType<typeof setInterval> | null>(null)

	// ─── Load from storage on mount ──────────────────────────────
	useEffect(() => {
		;(async () => {
			const [
				savedTasks,
				savedPersona,
				savedSessions,
				savedApps,
				savedProfile,
				savedShield,
				savedTheme,
				savedNotif,
				savedPerms,
				savedTutorial,
				savedSync,
				savedAchieve,
				savedExams,
				savedDecks,
				savedPartners,
				savedWellbeing
			] = await Promise.all([
				loadJSON<Task[]>(STORAGE_KEY_TASKS, []),
				loadJSON<PersonaType>(STORAGE_KEY_PERSONA, 'Mom'),
				loadJSON<DaySession[]>(STORAGE_KEY_SESSIONS, []),
				loadJSON<Partial<AppType>[]>(STORAGE_KEY_APPS, DEFAULT_APPS),
				loadJSON<UserProfile>(STORAGE_KEY_USER_PROFILE, DEFAULT_PROFILE),
				loadJSON<boolean>(STORAGE_KEY_GLOBAL_SHIELD, true),
				loadJSON<'light' | 'dark' | 'system'>(STORAGE_KEY_THEME_MODE, 'light'),
				loadJSON<NotificationSchedule>(STORAGE_KEY_NOTIF_SCHEDULE, DEFAULT_NOTIF_SCHEDULE),
				loadJSON<PermissionsState>(STORAGE_KEY_PERMISSIONS, DEFAULT_PERMISSIONS),
				loadJSON<boolean>(STORAGE_KEY_TUTORIAL_SEEN, false),
				loadJSON<number | null>(STORAGE_KEY_LAST_SYNC, Date.now() - 3600000 * 2),
				loadJSON<{ xp: number; badges: BadgeItem[]; quests: QuestItem[] } | null>(STORAGE_KEY_ACHIEVEMENTS, null),
				loadJSON<ExamTracker>(STORAGE_KEY_EXAMS, DEFAULT_EXAM_TRACKER),
				loadJSON<FlashcardDeckItem[]>(STORAGE_KEY_DECKS, DEFAULT_DECKS),
				loadJSON<AccountabilityPartnerItem[]>(STORAGE_KEY_PARTNERS, DEFAULT_PARTNERS),
				loadJSON<WellbeingData>(STORAGE_KEY_WELLBEING, DEFAULT_WELLBEING)
			])

			setTasks(savedTasks)
			setPersonaState(savedPersona)
			setSessionHistory(savedSessions)
			setBlockedApps(normalizeBlockedApps(savedApps))
			setUserProfileState(savedProfile)
			setGlobalShieldEnabledState(savedShield)
			setThemeModeState(savedTheme)
			setNotificationScheduleState(savedNotif)
			setPermissionsState(savedPerms)
			if (!savedTutorial) setTutorialOverlayVisible(false)
			setLastSyncTime(savedSync)
			if (savedAchieve) {
				setXp(savedAchieve.xp)
				if (savedAchieve.badges) setBadges(savedAchieve.badges)
				if (savedAchieve.quests) setQuests(savedAchieve.quests)
			}
			setExamTracker(savedExams)
			setDecks(savedDecks)
			setPartners(savedPartners)
			setWellbeing(savedWellbeing)
			setLoaded(true)
		})()
	}, [])

	// ─── Persistence effects ──────────────────────────────────────
	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_TASKS, tasks)
	}, [tasks, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_PERSONA, persona)
	}, [persona, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_SESSIONS, sessionHistory)
	}, [sessionHistory, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_APPS, blockedApps)
	}, [blockedApps, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_USER_PROFILE, userProfile)
	}, [userProfile, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_GLOBAL_SHIELD, globalShieldEnabled)
	}, [globalShieldEnabled, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_THEME_MODE, themeMode)
	}, [themeMode, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_NOTIF_SCHEDULE, notificationSchedule)
	}, [notificationSchedule, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_PERMISSIONS, permissions)
	}, [permissions, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_ACHIEVEMENTS, { xp, badges, quests })
	}, [xp, badges, quests, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_EXAMS, examTracker)
	}, [examTracker, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_DECKS, decks)
	}, [decks, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_PARTNERS, partners)
	}, [partners, loaded])

	useEffect(() => {
		if (loaded) saveJSON(STORAGE_KEY_WELLBEING, wellbeing)
	}, [wellbeing, loaded])

	// ─── Timer engine ─────────────────────────────────────────────
	useEffect(() => {
		if (timer.isRunning) {
			timerInterval.current = setInterval(() => {
				setTimer((prev) => {
					const elapsed = prev.elapsed + (Date.now() - (prev.startedAt ?? Date.now()))
					if (elapsed >= prev.totalMs) {
						clearInterval(timerInterval.current!)
						return { ...prev, isRunning: false, elapsed: prev.totalMs, startedAt: null }
					}
					return { ...prev, startedAt: Date.now(), elapsed }
				})
			}, 1000)
		} else {
			if (timerInterval.current) clearInterval(timerInterval.current)
		}
		return () => {
			if (timerInterval.current) clearInterval(timerInterval.current)
		}
	}, [timer.isRunning])

	const startTimer = useCallback((totalMs: number) => {
		setTimer({ isRunning: true, startedAt: Date.now(), elapsed: 0, totalMs })
	}, [])

	const resumeTimer = useCallback(() => {
		setTimer((prev) => {
			if (prev.isRunning || prev.totalMs <= 0 || prev.elapsed >= prev.totalMs) {
				return prev
			}
			return { ...prev, isRunning: true, startedAt: Date.now() }
		})
	}, [])

	const pauseTimer = useCallback(() => {
		setTimer((prev) => ({
			...prev,
			isRunning: false,
			elapsed: prev.elapsed + (prev.startedAt ? Date.now() - prev.startedAt : 0),
			startedAt: null
		}))
	}, [])

	const resetTimer = useCallback((totalMs: number) => {
		setTimer({ isRunning: false, startedAt: null, elapsed: 0, totalMs })
	}, [])

	// ─── Tasks ────────────────────────────────────────────────────
	const addTask = (title: string, priority: string, durationMinutes = 25, options?: AddTaskOptions) => {
		const trimmedTitle = title.trim()
		if (!trimmedTitle) return

		const sanitizedSteps = Array.isArray(options?.breakdownSteps)
			? options?.breakdownSteps.map((step) => step.trim()).filter((step) => step.length > 0)
			: undefined

		const initialSubtasks: Subtask[] = options?.subtasks || (sanitizedSteps ? sanitizedSteps.map((s, idx) => ({ id: `sub-${idx}-${Date.now()}`, title: s, completed: false })) : [])

		setTasks((prev) => [
			{
				id: Math.random().toString(36).slice(2),
				title: trimmedTitle,
				priority,
				durationMinutes,
				isCompleted: false,
				createdAt: Date.now(),
				breakdownSteps: sanitizedSteps && sanitizedSteps.length > 0 ? sanitizedSteps : undefined,
				notes: options?.notes?.trim() ? options.notes.trim() : undefined,
				source: options?.source ?? 'manual',
				dueDate: options?.dueDate || todayStr(),
				scheduledTime: options?.scheduledTime || '09:00 AM',
				subtasks: initialSubtasks,
				subject: options?.subject || 'General Study'
			},
			...prev
		])
		addXp(25)
	}

	const completeTask = (id: string) => {
		setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, isCompleted: true, completedAt: Date.now() } : t)))
		setActiveTaskId(null)
		addXp(50)
	}

	const toggleTaskCompletion = (id: string) => {
		setTasks((prev) =>
			prev.map((task) => {
				if (task.id !== id) return task
				const nextCompleted = !task.isCompleted
				if (nextCompleted) addXp(50)
				return {
					...task,
					isCompleted: nextCompleted,
					completedAt: nextCompleted ? Date.now() : undefined
				}
			})
		)
		if (activeTaskId === id) setActiveTaskId(null)
	}

	const deleteTask = (id: string) => {
		setTasks((prev) => prev.filter((t) => t.id !== id))
		if (activeTaskId === id) setActiveTaskId(null)
	}

	const editTask = (
		id: string,
		title: string,
		priority: string,
		durationMinutes: number,
		options?: AddTaskOptions
	) => {
		const trimmedTitle = title.trim()
		const sanitizedSteps = Array.isArray(options?.breakdownSteps)
			? options.breakdownSteps.map((step) => step.trim()).filter((step) => step.length > 0)
			: undefined

		setTasks((prev) =>
			prev.map((task) => {
				if (task.id !== id) return task

				return {
					...task,
					title: trimmedTitle || task.title,
					priority,
					durationMinutes,
					breakdownSteps: sanitizedSteps
						? sanitizedSteps.length > 0
							? sanitizedSteps
							: undefined
						: task.breakdownSteps,
					notes:
						options?.notes !== undefined ? (options.notes.trim() ? options.notes.trim() : undefined) : task.notes,
					source: options?.source ?? task.source,
					dueDate: options?.dueDate !== undefined ? options.dueDate : task.dueDate,
					scheduledTime: options?.scheduledTime !== undefined ? options.scheduledTime : task.scheduledTime,
					subtasks: options?.subtasks !== undefined ? options.subtasks : task.subtasks,
					subject: options?.subject !== undefined ? options.subject : task.subject
				}
			})
		)
	}

	const toggleSubtaskCompletion = (taskId: string, subtaskId: string) => {
		setTasks((prev) =>
			prev.map((t) => {
				if (t.id !== taskId || !t.subtasks) return t
				const nextSubtasks = t.subtasks.map((st) => (st.id === subtaskId ? { ...st, completed: !st.completed } : st))
				return { ...t, subtasks: nextSubtasks }
			})
		)
	}

	const addSubtask = (taskId: string, title: string) => {
		const trimmed = title.trim()
		if (!trimmed) return
		setTasks((prev) =>
			prev.map((t) => {
				if (t.id !== taskId) return t
				const nextSubtasks = [...(t.subtasks || []), { id: `st-${Date.now()}`, title: trimmed, completed: false }]
				return { ...t, subtasks: nextSubtasks }
			})
		)
	}

	const setTaskSchedule = (taskId: string, dueDate?: string, scheduledTime?: string, subject?: string) => {
		setTasks((prev) =>
			prev.map((t) => {
				if (t.id !== taskId) return t
				return {
					...t,
					dueDate: dueDate ?? t.dueDate,
					scheduledTime: scheduledTime ?? t.scheduledTime,
					subject: subject ?? t.subject
				}
			})
		)
	}

	// ─── Sessions / streak ────────────────────────────────────────
	const recordSession = (minutes: number) => {
		const today = todayStr()
		setSessionHistory((prev) => {
			const existing = prev.find((s) => s.date === today)
			if (existing) {
				return prev.map((s) =>
					s.date === today ? { ...s, minutes: s.minutes + minutes, sessions: s.sessions + 1 } : s
				)
			}
			return [{ date: today, minutes, sessions: 1, moodRatings: [] }, ...prev]
		})
		setBlockedApps((prev) =>
			prev.map((app) => ({
				...app,
				focusDebtMinutes: Math.max(app.focusDebtMinutes - Math.round(minutes * 0.5), 0)
			}))
		)
		addXp(Math.round(minutes * 2))
	}

	const logMood = (mood: string) => {
		const today = todayStr()
		setSessionHistory((prev) => {
			const existing = prev.find((s) => s.date === today)
			if (existing) {
				return prev.map((s) => (s.date === today ? { ...s, moodRatings: [...(s.moodRatings || []), mood] } : s))
			}
			return [{ date: today, minutes: 0, sessions: 0, moodRatings: [mood] }, ...prev]
		})
	}

	const daysConsecutive = calcStreak(sessionHistory)

	// ─── App lock ─────────────────────────────────────────────────
	const toggleAppLock = (id: string) => {
		setBlockedApps((prev) => prev.map((app) => (app.id === id ? { ...app, locked: !app.locked } : app)))
	}

	const updateAppDailyLimit = (id: string, minutes: number) => {
		setBlockedApps((prev) =>
			prev.map((app) => {
				if (app.id !== id) return app
				const nextLimit = clamp(Math.round(minutes), MIN_APP_LIMIT_MINUTES, MAX_APP_LIMIT_MINUTES)
				const overflowDebt = Math.max(app.todayUsageMinutes - nextLimit, 0) * 2
				return {
					...app,
					dailyLimitMinutes: nextLimit,
					focusDebtMinutes: Math.max(app.focusDebtMinutes, overflowDebt)
				}
			})
		)
	}

	const logAppUsage = (id: string, minutes: number) => {
		if (!Number.isFinite(minutes) || minutes === 0) return
		const today = todayStr()

		setBlockedApps((prev) =>
			prev.map((app) => {
				if (app.id !== id) return app
				const { todayUsageMinutes: currentUsage, usageHistory } = syncAppUsageWindow(app, app, today)
				const nextUsage = clamp(currentUsage + Math.round(minutes), 0, MAX_TRACKED_USAGE_MINUTES)
				const nextHistory = [...usageHistory]
				nextHistory[nextHistory.length - 1] = nextUsage
				const overflowDebt = Math.max(nextUsage - app.dailyLimitMinutes, 0) * 2
				return {
					...app,
					todayUsageMinutes: nextUsage,
					usageHistory: nextHistory,
					focusDebtMinutes: Math.max(app.focusDebtMinutes, overflowDebt),
					usageDate: today
				}
			})
		)
	}

	const setPersona = (p: PersonaType) => setPersonaState(p)

	// ─── User Profile & Account ──────────────────────────────────
	const updateUserProfile = (patch: Partial<UserProfile>) => {
		setUserProfileState((prev) => ({ ...prev, ...patch }))
	}

	const deleteAccount = async () => {
		await logout()
		setUserProfileState({
			name: 'Guest User',
			email: '',
			isGuest: true,
			examType: 'General Study',
			goals: '',
			wakeTime: '07:00 AM',
			avatar: ''
		})
	}

	// ─── Global Shield Rule ──────────────────────────────────────
	const setGlobalShieldEnabled = (enabled: boolean) => {
		setGlobalShieldEnabledState(enabled)
		if (enabled) {
			setNuclearMode(true)
		}
	}

	// ─── Theme Mode ──────────────────────────────────────────────
	const setThemeMode = (mode: 'light' | 'dark' | 'system') => {
		setThemeModeState(mode)
	}

	// ─── Notification Schedule ───────────────────────────────────
	const updateNotificationSchedule = (schedulePatch: Partial<NotificationSchedule>) => {
		setNotificationScheduleState((prev) => ({ ...prev, ...schedulePatch }))
	}

	// ─── Permissions ─────────────────────────────────────────────
	const updatePermission = (key: keyof PermissionsState, granted: boolean) => {
		setPermissionsState((prev) => ({ ...prev, [key]: granted }))
	}

	// ─── Tutorial Tour ───────────────────────────────────────────
	const showTutorial = () => setTutorialOverlayVisible(true)
	const dismissTutorial = () => {
		setTutorialOverlayVisible(false)
		saveJSON(STORAGE_KEY_TUTORIAL_SEEN, true)
	}

	// ─── Sync & Backup ───────────────────────────────────────────
	const triggerSync = async () => {
		setSyncStatus('syncing')
		await new Promise((resolve) => setTimeout(resolve, 1400))
		setLastSyncTime(Date.now())
		setSyncStatus('synced')
		saveJSON(STORAGE_KEY_LAST_SYNC, Date.now())
	}

	const exportData = () => {
		const payload = {
			version: '1.4.2',
			exportedAt: new Date().toISOString(),
			userProfile,
			tasks,
			sessionHistory,
			blockedApps,
			examTracker,
			decks,
			xp
		}
		return JSON.stringify(payload, null, 2)
	}

	const importData = async (jsonStr: string) => {
		try {
			const data = JSON.parse(jsonStr)
			if (data.tasks) setTasks(data.tasks)
			if (data.sessionHistory) setSessionHistory(data.sessionHistory)
			if (data.userProfile) setUserProfileState(data.userProfile)
			if (data.examTracker) setExamTracker(data.examTracker)
			if (data.decks) setDecks(data.decks)
			if (typeof data.xp === 'number') setXp(data.xp)
			await triggerSync()
			return true
		} catch (err) {
			console.warn('Import error:', err)
			return false
		}
	}

	// ─── XP & Gamification ───────────────────────────────────────
	const level = Math.max(1, Math.floor(xp / 250) + 1)

	const addXp = (amount: number) => {
		setXp((prev) => prev + amount)
	}

	// ─── Exam Tracker ────────────────────────────────────────────
	const updateExamInfo = (examName: string, examDate: string, targetScore: string) => {
		setExamTracker((prev) => ({
			...prev,
			examName,
			examDate,
			targetScore
		}))
	}

	const addExamSubject = (name: string, icon = 'book') => {
		const trimmed = name.trim()
		if (!trimmed) return
		setExamTracker((prev) => ({
			...prev,
			subjects: [
				...prev.subjects,
				{
					id: `subj-${Date.now()}`,
					name: trimmed,
					icon,
					chapters: []
				}
			]
		}))
	}

	const toggleChapterCompletion = (subjectId: string, chapterId: string) => {
		setExamTracker((prev) => ({
			...prev,
			subjects: prev.subjects.map((subj) => {
				if (subj.id !== subjectId) return subj
				return {
					...subj,
					chapters: subj.chapters.map((ch) => {
						if (ch.id !== chapterId) return ch
						const nextState = !ch.completed
						if (nextState) addXp(30)
						return { ...ch, completed: nextState }
					})
				}
			})
		}))
	}

	const addChapter = (subjectId: string, title: string) => {
		const trimmed = title.trim()
		if (!trimmed) return
		setExamTracker((prev) => ({
			...prev,
			subjects: prev.subjects.map((subj) => {
				if (subj.id !== subjectId) return subj
				return {
					...subj,
					chapters: [...subj.chapters, { id: `ch-${Date.now()}`, title: trimmed, completed: false }]
				}
			})
		}))
	}

	// ─── Flashcard Decks ─────────────────────────────────────────
	const addDeck = (title: string, subject: string, color = '#2DBE8E') => {
		const trimmed = title.trim()
		if (!trimmed) return
		setDecks((prev) => [
			...prev,
			{
				id: `deck-${Date.now()}`,
				title: trimmed,
				subject: subject.trim() || 'General',
				color,
				cards: []
			}
		])
	}

	const addCardToDeck = (deckId: string, front: string, back: string) => {
		setDecks((prev) =>
			prev.map((d) => {
				if (d.id !== deckId) return d
				return {
					...d,
					cards: [
						...d.cards,
						{
							id: `card-${Date.now()}`,
							front: front.trim(),
							back: back.trim(),
							correctReviews: 0,
							reviews: 0
						}
					]
				}
			})
		)
	}

	const reviewDeckCard = (deckId: string, cardId: string, isCorrect: boolean) => {
		setDecks((prev) =>
			prev.map((d) => {
				if (d.id !== deckId) return d
				return {
					...d,
					cards: d.cards.map((c) => {
						if (c.id !== cardId) return c
						return {
							...c,
							reviews: c.reviews + 1,
							correctReviews: isCorrect ? c.correctReviews + 1 : c.correctReviews,
							lastReviewed: Date.now()
						}
					})
				}
			})
		)
		addXp(isCorrect ? 15 : 5)
	}

	// ─── Accountability Partners ─────────────────────────────────
	const invitePartner = (nameOrCode: string) => {
		const trimmed = nameOrCode.trim()
		if (!trimmed) return
		setPartners((prev) => [
			...prev,
			{
				id: `partner-${Date.now()}`,
				name: trimmed,
				avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=160&auto=format&fit=crop&q=80',
				status: 'online',
				currentTask: 'Waiting for first sync',
				streak: 1,
				sharedMinutesToday: 0,
				isPending: false
			}
		])
	}

	const acceptPartner = (id: string) => {
		setPartners((prev) => prev.map((p) => (p.id === id ? { ...p, isPending: false, status: 'online' } : p)))
	}

	const nudgePartner = (id: string) => {
		setPartners((prev) =>
			prev.map((p) => {
				if (p.id !== id) return p
				return { ...p, sharedMinutesToday: p.sharedMinutesToday + 1 }
			})
		)
	}

	// ─── Wellbeing ───────────────────────────────────────────────
	const toggleWindDownItem = (id: string) => {
		setWellbeing((prev) => ({
			...prev,
			windDownRoutine: prev.windDownRoutine.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
		}))
		addXp(15)
	}

	const logBreathingSession = (minutes: number) => {
		setWellbeing((prev) => ({
			...prev,
			breathingMinutesToday: prev.breathingMinutesToday + minutes
		}))
		addXp(minutes * 10)
	}

	const setSleepTarget = (target: number, actual: number) => {
		setWellbeing((prev) => ({
			...prev,
			sleepTargetHours: target,
			actualSleepHours: actual
		}))
	}

	// ─── Data Controls ───────────────────────────────────────────
	const resetStreak = async () => {
		setSessionHistory([])
		await deleteItemAsync(STORAGE_KEY_SESSIONS)
	}

	const clearAllLocalData = async () => {
		await logout()
		setDecks([])
		setExamTracker(DEFAULT_EXAM_TRACKER)
		setPartners([])
		setXp(0)
	}

	// ─── Logout ───────────────────────────────────────────────────
	const logout = async () => {
		setActiveTaskId(null)
		setPersonaState('Mom')
		setTasks([])
		setNuclearMode(false)
		setBlockedApps(DEFAULT_APPS.map((app) => ({ ...app, usageDate: todayStr() })))
		setSessionHistory([])
		setTimer({ isRunning: false, startedAt: null, elapsed: 0, totalMs: 0 })
		await Promise.all([
			deleteItemAsync(STORAGE_KEY_TASKS),
			deleteItemAsync(STORAGE_KEY_PERSONA),
			deleteItemAsync(STORAGE_KEY_SESSIONS),
			deleteItemAsync(STORAGE_KEY_APPS)
		])
	}

	return (
		<AppContext.Provider
			value={{
				persona,
				setPersona,
				tasks,
				addTask,
				completeTask,
				toggleTaskCompletion,
				deleteTask,
				editTask,
				activeTaskId,
				setActiveTaskId,
				nuclearMode,
				setNuclearMode,
				blockedApps,
				toggleAppLock,
				updateAppDailyLimit,
				logAppUsage,
				daysConsecutive,
				sessionHistory,
				recordSession,
				logMood,
				timer,
				startTimer,
				resumeTimer,
				pauseTimer,
				resetTimer,
				logout,
				userProfile,
				updateUserProfile,
				deleteAccount,
				globalShieldEnabled,
				setGlobalShieldEnabled,
				themeMode,
				setThemeMode,
				notificationSchedule,
				updateNotificationSchedule,
				permissions,
				updatePermission,
				tutorialOverlayVisible,
				showTutorial,
				dismissTutorial,
				lastSyncTime,
				syncStatus,
				triggerSync,
				exportData,
				importData,
				xp,
				level,
				badges,
				quests,
				addXp,
				examTracker,
				updateExamInfo,
				addExamSubject,
				toggleChapterCompletion,
				addChapter,
				decks,
				addDeck,
				addCardToDeck,
				reviewDeckCard,
				partners,
				invitePartner,
				acceptPartner,
				nudgePartner,
				wellbeing,
				toggleWindDownItem,
				logBreathingSession,
				setSleepTarget,
				toggleSubtaskCompletion,
				addSubtask,
				setTaskSchedule,
				resetStreak,
				clearAllLocalData
			}}
		>
			{children}
		</AppContext.Provider>
	)
}

export const useAppContext = () => useContext(AppContext)
