import React, { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type SetStateAction } from 'react'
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
	STORAGE_KEY_ACHIEVEMENTS,
	STORAGE_KEY_EXAMS,
	STORAGE_KEY_DECKS,
	STORAGE_KEY_PARTNERS,
	STORAGE_KEY_WELLBEING,
	STORAGE_KEY_ANALYTICS,
	getItemAsync,
	setItemAsync,
	deleteItemAsync,
	restoreLocalCollections
} from '@/constants/storage'
import { studyDateKey } from '@/lib/study-dates'
import { addedUsageDebt, capFocusDebt, countRevisionStreak, focusDebtBalance, MAX_FOCUS_DEBT, repayFocusDebt } from '@/lib/revision-progress'
import { clearTaraSession } from '@/lib/tara-api'
import { deleteAllLocalTaraHistory } from '@/lib/tara-history'
import type { StudyProgressSnapshot } from '@/lib/study-backup'
import type { ExamBoard } from '@/constants/learning'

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
	reviewDeckId?: string
}

interface AddTaskOptions {
	breakdownSteps?: string[]
	notes?: string
	source?: 'manual' | 'ai'
	dueDate?: string
	scheduledTime?: string
	subtasks?: Subtask[]
	subject?: string
	reviewDeckId?: string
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
	debtRepaid?: number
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
	examBoard?: ExamBoard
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
	breathingDay?: string
}

interface AppContextData {
	isAppLoaded: boolean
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
	logout: () => Promise<void>

	// Phase 2, 3, 4 extensions & settings
	userProfile: UserProfile
	updateUserProfile: (profile: Partial<UserProfile>) => void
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
	getStudyProgressSnapshot: () => StudyProgressSnapshot
	prepareStudyProgressRestore: (snapshot: StudyProgressSnapshot) => { entries: [string, string][]; apply: () => void }
	xp: number
	level: number
	badges: BadgeItem[]
	quests: QuestItem[]
	addXp: (amount: number) => void
	examTracker: ExamTracker
	updateExamInfo: (examName: string, examDate: string, targetScore: string, examBoard?: ExamBoard) => void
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
	return studyDateKey(new Date())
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
		todayUsageMinutes: 0,
		usageHistory: [0, 0, 0, 0, 0, 0, 0],
		focusDebtMinutes: 0,
		usageDate: todayStr()
	},
	{
		id: 'a2',
		name: 'TikTok',
		locked: true,
		icon: 'logo-tiktok',
		dailyLimitMinutes: 75,
		todayUsageMinutes: 0,
		usageHistory: [0, 0, 0, 0, 0, 0, 0],
		focusDebtMinutes: 0,
		usageDate: todayStr()
	},
	{
		id: 'a3',
		name: 'YouTube',
		locked: true,
		icon: 'logo-youtube',
		dailyLimitMinutes: 120,
		todayUsageMinutes: 0,
		usageHistory: [0, 0, 0, 0, 0, 0, 0],
		focusDebtMinutes: 0,
		usageDate: todayStr()
	},
	{
		id: 'a4',
		name: 'Messages',
		locked: false,
		icon: 'chatbubbles',
		dailyLimitMinutes: 60,
		todayUsageMinutes: 0,
		usageHistory: [0, 0, 0, 0, 0, 0, 0],
		focusDebtMinutes: 0,
		usageDate: todayStr()
	}
]

const DEFAULT_PROFILE: UserProfile = {
	name: 'Alex Chen',
	email: 'alex.chen@study.org',
	isGuest: false,
	examType: 'GCSE',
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
	quietHoursEnd: '07:00'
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
	examName: 'GCSE revision',
	examDate: '',
	targetScore: '',
	subjects: [
		{
			id: 'uk-maths', name: 'Maths', icon: 'calculator',
			chapters: [
				{ id: 'uk-maths-1', title: 'Algebra and graphs', completed: false },
				{ id: 'uk-maths-2', title: 'Ratio and proportion', completed: false }
			]
		},
		{
			id: 'uk-science', name: 'Science', icon: 'flask',
			chapters: [
				{ id: 'uk-science-1', title: 'Cell biology', completed: false },
				{ id: 'uk-science-2', title: 'Energy and forces', completed: false }
			]
		},
		{
			id: 'uk-english', name: 'English', icon: 'book',
			chapters: [
				{ id: 'uk-english-1', title: 'Reading for meaning', completed: false },
				{ id: 'uk-english-2', title: 'Writing for purpose and audience', completed: false }
			]
		}
	]
}

const DEFAULT_DECKS: FlashcardDeckItem[] = [
	{
		id: 'uk-deck-maths', title: 'Expanding brackets', subject: 'Maths', color: '#e8cdb3',
		cards: [{ id: 'uk-card-brackets', front: 'Expand 3(2x − 4).', back: '6x − 12. Multiply both terms by 3.', correctReviews: 0, reviews: 0 }]
	},
	{
		id: 'uk-deck-science', title: 'Cell biology', subject: 'Biology', color: '#a6c596',
		cards: [{ id: 'uk-card-osmosis', front: 'What moves in osmosis?', back: 'Water moves through a partially permeable membrane.', correctReviews: 0, reviews: 0 }]
	},
	{
		id: 'uk-deck-history', title: 'Source analysis', subject: 'History', color: '#d8b5a0',
		cards: [{ id: 'uk-card-evidence', front: 'What three details help you establish a source’s origin?', back: 'Who created it, when they created it and why.', correctReviews: 0, reviews: 0 }]
	}
]

function migrateSampleExam(exam: ExamTracker) {
	const untouched = exam.examName === 'UPSC Civil Services Prelims' && exam.examDate === '2026-05-24' &&
		exam.targetScore === '125+ / 200' && exam.subjects.map(({ id }) => id).join(',') === 's1,s2,s3' &&
		exam.subjects.flatMap(({ chapters }) => chapters.map(({ id }) => id)).join(',') === 'c1,c2,c3,c4,c5,c6,c7,c8,c9,c10,c11,c12,c13' &&
		exam.subjects.flatMap(({ chapters }) => chapters.filter(({ completed }) => completed).map(({ id }) => id)).join(',') === 'c1,c2,c6,c7,c8,c11'
	return untouched ? DEFAULT_EXAM_TRACKER : exam
}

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
	breathingMinutesToday: 0,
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

	return capFocusDebt(apps.map((app, index) => {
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
			focusDebtMinutes: Math.max(0, Number.isFinite(app.focusDebtMinutes) ? savedDebt : overflowDebt),
			usageDate: today
		}
	}))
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
	const [{ blockedApps, sessionHistory }, setRevisionActivity] = useState<{ blockedApps: AppType[]; sessionHistory: DaySession[] }>({
		blockedApps: DEFAULT_APPS,
		sessionHistory: []
	})
	const setBlockedApps = useCallback((update: SetStateAction<AppType[]>) => {
		setRevisionActivity((current) => ({ ...current, blockedApps: typeof update === 'function' ? update(current.blockedApps) : update }))
	}, [])
	const setSessionHistory = useCallback((update: SetStateAction<DaySession[]>) => {
		setRevisionActivity((current) => ({ ...current, sessionHistory: typeof update === 'function' ? update(current.sessionHistory) : update }))
	}, [])
	const [loaded, setLoaded] = useState(false)

	// New states
	const [userProfile, setUserProfileState] = useState<UserProfile>(DEFAULT_PROFILE)
	const [globalShieldEnabled, setGlobalShieldEnabledState] = useState<boolean>(true)
	const [themeMode, setThemeModeState] = useState<'light' | 'dark' | 'system'>('dark')
	const [notificationSchedule, setNotificationScheduleState] = useState<NotificationSchedule>(DEFAULT_NOTIF_SCHEDULE)
	const [permissions, setPermissionsState] = useState<PermissionsState>(DEFAULT_PERMISSIONS)
	const [tutorialOverlayVisible, setTutorialOverlayVisible] = useState<boolean>(false)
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
				loadJSON<'light' | 'dark' | 'system'>(STORAGE_KEY_THEME_MODE, 'dark'),
				loadJSON<NotificationSchedule>(STORAGE_KEY_NOTIF_SCHEDULE, DEFAULT_NOTIF_SCHEDULE),
				loadJSON<PermissionsState>(STORAGE_KEY_PERMISSIONS, DEFAULT_PERMISSIONS),
				loadJSON<boolean>(STORAGE_KEY_TUTORIAL_SEEN, false),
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
			setUserProfileState(savedProfile.examType === 'UPSC / Competitive Exams' ? { ...savedProfile, examType: DEFAULT_PROFILE.examType } : savedProfile)
			setGlobalShieldEnabledState(savedShield)
			setThemeModeState(savedTheme)
			setNotificationScheduleState(savedNotif)
			setPermissionsState(savedPerms)
			if (!savedTutorial) setTutorialOverlayVisible(false)
			if (savedAchieve) {
				setXp(savedAchieve.xp)
				if (savedAchieve.badges) setBadges(savedAchieve.badges)
				if (savedAchieve.quests) setQuests(savedAchieve.quests)
			}
			setExamTracker(migrateSampleExam(savedExams))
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
				dueDate: options?.dueDate || studyDateKey(new Date()),
				scheduledTime: options?.scheduledTime || '09:00 AM',
				subtasks: initialSubtasks,
				subject: options?.subject || 'General Study',
				reviewDeckId: options?.reviewDeckId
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
					subject: options?.subject !== undefined ? options.subject : task.subject,
					reviewDeckId: options?.reviewDeckId ?? task.reviewDeckId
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
	const recordSession = useCallback((minutes: number) => {
		if (!Number.isFinite(minutes) || minutes <= 0) return
		const today = todayStr()
		setRevisionActivity((current) => {
			const debtRepaid = Math.min(focusDebtBalance(current.blockedApps), Math.floor(minutes))
			const updatedApps = repayFocusDebt(current.blockedApps, minutes)
			const existing = current.sessionHistory.find((entry) => entry.date === today)
			const updatedDay = {
				date: today,
				minutes: (existing?.minutes ?? 0) + minutes,
				sessions: (existing?.sessions ?? 0) + 1,
				moodRatings: existing?.moodRatings ?? [],
				debtRepaid: (existing?.debtRepaid ?? 0) + debtRepaid,
			}
			return { blockedApps: updatedApps, sessionHistory: [updatedDay, ...current.sessionHistory.filter((entry) => entry.date !== today)] }
		})
		setXp((points) => points + Math.round(minutes * 2))
	}, [])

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

	const daysConsecutive = countRevisionStreak(sessionHistory, todayStr())

	// ─── App lock ─────────────────────────────────────────────────
	const toggleAppLock = (id: string) => {
		setBlockedApps((prev) => prev.map((app) => (app.id === id ? { ...app, locked: !app.locked } : app)))
	}

	const updateAppDailyLimit = (id: string, minutes: number) => {
		setBlockedApps((prev) =>
			prev.map((app) => {
				if (app.id !== id) return app
				const nextLimit = clamp(Math.round(minutes), MIN_APP_LIMIT_MINUTES, MAX_APP_LIMIT_MINUTES)
				return {
					...app,
					dailyLimitMinutes: nextLimit
				}
			})
		)
	}

	const logAppUsage = (id: string, minutes: number) => {
		if (!Number.isFinite(minutes) || minutes === 0) return
		const today = todayStr()

		setBlockedApps((prev) => {
			const remainingAllowance = MAX_FOCUS_DEBT - focusDebtBalance(prev)
			return prev.map((app) => {
				if (app.id !== id) return app
				const { todayUsageMinutes: currentUsage, usageHistory } = syncAppUsageWindow(app, app, today)
				const nextUsage = clamp(currentUsage + Math.round(minutes), 0, MAX_TRACKED_USAGE_MINUTES)
				const nextHistory = [...usageHistory]
				nextHistory[nextHistory.length - 1] = nextUsage
				const overflowDebt = addedUsageDebt(currentUsage, nextUsage, app.dailyLimitMinutes)
				return {
					...app,
					todayUsageMinutes: nextUsage,
					usageHistory: nextHistory,
					focusDebtMinutes: app.focusDebtMinutes + Math.min(remainingAllowance, overflowDebt),
					usageDate: today
				}
			})
		})
	}

	const setPersona = (p: PersonaType) => setPersonaState(p)

	// ─── User Profile & Account ──────────────────────────────────
	const updateUserProfile = (patch: Partial<UserProfile>) => {
		setUserProfileState((prev) => ({ ...prev, ...patch }))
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

	const getStudyProgressSnapshot = (): StudyProgressSnapshot => ({ tasks, sessionHistory, blockedApps, examTracker, xp })
	const prepareStudyProgressRestore = (snapshot: StudyProgressSnapshot) => {
		const restoredApps = normalizeBlockedApps(snapshot.blockedApps)
		const restoredExam = migrateSampleExam(snapshot.examTracker)
		const entries: [string, string][] = [
			[STORAGE_KEY_TASKS, JSON.stringify(snapshot.tasks)],
			[STORAGE_KEY_SESSIONS, JSON.stringify(snapshot.sessionHistory)],
			[STORAGE_KEY_APPS, JSON.stringify(restoredApps)],
			[STORAGE_KEY_EXAMS, JSON.stringify(restoredExam)],
			[STORAGE_KEY_ACHIEVEMENTS, JSON.stringify({ xp: snapshot.xp, badges, quests })],
		]
		return {
			entries,
			apply: () => {
				setActiveTaskId(null)
				setTasks(snapshot.tasks)
				setRevisionActivity({ sessionHistory: snapshot.sessionHistory, blockedApps: restoredApps })
				setExamTracker(restoredExam)
				setXp(snapshot.xp)
			},
		}
	}

	// ─── XP & Gamification ───────────────────────────────────────
	const level = Math.max(1, Math.floor(xp / 250) + 1)

	const addXp = (amount: number) => {
		setXp((prev) => prev + amount)
	}

	// ─── Exam Tracker ────────────────────────────────────────────
	const updateExamInfo = (examName: string, examDate: string, targetScore: string, examBoard?: ExamBoard) => {
		setExamTracker((prev) => ({
			...prev,
			examName,
			examDate,
			targetScore,
			examBoard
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
		if (!Number.isFinite(minutes) || minutes <= 0) return
		const today = studyDateKey(new Date())
		setWellbeing((prev) => ({
			...prev,
			breathingDay: today,
			breathingMinutesToday: (prev.breathingDay === today ? prev.breathingMinutesToday : 0) + minutes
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
		const resetBadges = DEFAULT_BADGES.map((badge) => ({ ...badge, unlocked: false, progress: 0 }))
		const resetQuests = DEFAULT_QUESTS.map((quest) => ({ ...quest, completed: false, progress: 0 }))
		const emptyApps = DEFAULT_APPS.map((app) => ({
			...app, todayUsageMinutes: 0, focusDebtMinutes: 0, usageHistory: app.usageHistory.map(() => 0), usageDate: todayStr(),
		}))
		const emptyWellbeing = {
			...DEFAULT_WELLBEING, breathingMinutesToday: 0,
			windDownRoutine: DEFAULT_WELLBEING.windDownRoutine.map((item) => ({ ...item, done: false })),
		}
		await restoreLocalCollections([
			[STORAGE_KEY_TASKS, '[]'], [STORAGE_KEY_SESSIONS, '[]'], [STORAGE_KEY_APPS, JSON.stringify(emptyApps)],
			[STORAGE_KEY_DECKS, '[]'], [STORAGE_KEY_EXAMS, JSON.stringify(DEFAULT_EXAM_TRACKER)], [STORAGE_KEY_PARTNERS, '[]'],
			[STORAGE_KEY_WELLBEING, JSON.stringify(emptyWellbeing)],
			[STORAGE_KEY_ANALYTICS, '[]'],
			[STORAGE_KEY_ACHIEVEMENTS, JSON.stringify({ xp: 0, badges: resetBadges, quests: resetQuests })],
		])
		await deleteAllLocalTaraHistory()
		await logout()
		setUserProfileState({ name: 'Guest User', email: '', isGuest: true, examType: 'General Study', goals: '', wakeTime: '07:00 AM', avatar: '' })
		setPersonaState('Mom')
		setTasks([])
		setRevisionActivity({ blockedApps: emptyApps, sessionHistory: [] })
		setDecks([])
		setExamTracker(DEFAULT_EXAM_TRACKER)
		setPartners([])
		setWellbeing(emptyWellbeing)
		setBadges(resetBadges)
		setQuests(resetQuests)
		setXp(0)
	}

	// ─── Logout ───────────────────────────────────────────────────
	const logout = async () => {
		await clearTaraSession()
		setUserProfileState((current) => ({ ...current, name: 'Guest User', email: '', isGuest: true, avatar: '' }))
		setActiveTaskId(null)
		setNuclearMode(false)
		setTimer({ isRunning: false, startedAt: null, elapsed: 0, totalMs: 0 })
	}

	return (
		<AppContext.Provider
			value={{
				isAppLoaded: loaded,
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
				getStudyProgressSnapshot,
				prepareStudyProgressRestore,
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
