import { useRef, useState, type ComponentRef, type ComponentProps } from 'react'
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'

import { useReducedMotion } from 'react-native-reanimated'

import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { DashboardFocusCarousel } from '@/components/dashboard-focus-carousel'
import { FocusDebtCard } from '@/components/focus-debt-card'
import { DashboardFlashcards } from '@/components/dashboard-flashcards'
import { TakeResetShortcut } from '@/components/take-reset-shortcut'
import { WorkspaceQuickAdd } from '@/components/workspace-header-actions'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext, type Task } from '@/context/AppContext'
import { useMarketContext } from '@/context/MarketContext'
import { focusDebtBalance } from '@/lib/revision-progress'
import { daysUntilStudyDate, studyDateKey } from '@/lib/study-dates'

type IconName = ComponentProps<typeof Ionicons>['name']
type StudyTool = { title: string; description: string; icon: IconName; href: Href }

const primaryTools: StudyTool[] = [
	{ title: 'Planner', description: 'Schedule focus blocks', icon: 'time-outline', href: '/planner' },
	{ title: 'Calendar', description: 'See upcoming tasks', icon: 'calendar-outline', href: '/calendar' },
	{ title: 'Study Library', description: 'Lesson videos and notes', icon: 'book-outline', href: '/study-library' },
	{ title: 'Exam tracker', description: 'Track exams and dates', icon: 'school-outline', href: '/exam-tracker' }
]

const extraTools: StudyTool[] = [
	{ title: 'Flashcard decks', description: 'Organize revision cards', icon: 'layers-outline', href: '/flashcard-decks' },
	{ title: 'Study rooms', description: 'Connect with other learners', icon: 'people-outline', href: '/community' },
	{ title: 'Partners', description: 'Find accountability partners', icon: 'heart-outline', href: '/accountability' },
	{ title: 'Achievements', description: 'See your earned badges', icon: 'trophy-outline', href: '/achievements' },
	{ title: 'Breathing', description: 'Take a guided break', icon: 'leaf-outline', href: '/wellbeing' }
]

const taskFilters = [
	{ value: 'pending', label: 'Pending' },
	{ value: 'all', label: 'All' },
	{ value: 'completed', label: 'Done' }
] as const

function formatFocusTime(totalMinutes: number) {
	const hours = Math.floor(totalMinutes / 60)
	const minutes = totalMinutes % 60
	if (!hours) return `${minutes} min`
	return minutes ? `${hours}h ${minutes}m` : `${hours}h`
}

function ToolCard({ tool }: { tool: StudyTool }) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`${tool.title}. ${tool.description}`}
			onPress={() => router.push(tool.href)}
			style={({ pressed }) => [styles.toolCard, pressed && styles.pressed]}
		>
			<View style={styles.toolTop} aria-hidden>
				<View style={styles.toolIcon}>
					<Ionicons name={tool.icon} size={17} color={colors.primary} />
				</View>
				<Ionicons name="chevron-forward" size={15} color={colors.inkSoft} />
			</View>
			<Text style={styles.toolTitle}>{tool.title}</Text>
			<Text style={styles.toolDescription}>{tool.description}</Text>
		</Pressable>
	)
}

export default function CommandDashboardScreen() {
	const { isAppLoaded, tasks, blockedApps, examTracker, setActiveTaskId, setNuclearMode, sessionHistory, daysConsecutive, toggleTaskCompletion, deleteTask } = useAppContext()
	const { isLibraryLoaded, dueFlashcards, studyNotes } = useMarketContext()
	const [showExtraTools, setShowExtraTools] = useState(false)
	const [taskFilter, setTaskFilter] = useState<(typeof taskFilters)[number]['value']>('pending')
	const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
	const taskSectionY = useRef(0)
	const reduceMotion = useReducedMotion()
	const today = new Date()
	const todayKey = studyDateKey(today)
	const todaySessions = sessionHistory.find((entry) => entry.date === todayKey)
	const pendingTasks = tasks.filter((task) => !task.isCompleted)
	const completedCount = tasks.length - pendingTasks.length
	const hasPendingTask = pendingTasks.length > 0
	const taskCompletion = tasks.length ? (completedCount / tasks.length) * 100 : 0
	const daysToExam = daysUntilStudyDate(examTracker.examDate, today)
	const todayTask = pendingTasks.find((task) => task.dueDate === todayKey) ??
		pendingTasks.find((task) => !task.dueDate || task.dueDate < todayKey)

	const filteredTasks = tasks
		.filter((task) => taskFilter === 'all' || task.isCompleted === (taskFilter === 'completed'))
		.sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted) || a.createdAt - b.createdAt)

	const startFocus = (task?: Task) => {
		if (!task) {
			router.push('/modal')
			return
		}
		setActiveTaskId(task.id)
		setNuclearMode(true)
		router.push({ pathname: '/pomodoro', params: { start: String(Date.now()), taskId: task.id, minutes: String(task.durationMinutes), subject: task.title } })
	}

	const startRevision = () => {
		if (pendingTasks[0]) {
			startFocus(pendingTasks[0])
			return
		}
		router.push({ pathname: '/pomodoro', params: { start: String(Date.now()) } })
	}

	const openTasks = () => {
		setTaskFilter('pending')
		scroll.current?.scrollTo({ y: Math.max(0, taskSectionY.current - 12), animated: !reduceMotion })
	}

	const confirmDelete = (id: string, title: string) => {
		const message = `“${title}” will be removed from your task list.`
		if (Platform.OS === 'web') {
			if (window.confirm(message)) deleteTask(id)
			return
		}
		Alert.alert('Delete task?', message, [
			{ text: 'Cancel', style: 'cancel' },
			{ text: 'Delete', style: 'destructive', onPress: () => deleteTask(id) }
		])
	}

	const nextAction: { title: string; detail: string; icon: IconName; run: () => void } = dueFlashcards.length > 0
		? {
			title: `Review ${dueFlashcards.length} due ${dueFlashcards.length === 1 ? 'card' : 'cards'}`,
			detail: 'Practise the cards ready for another look.',
			icon: 'layers-outline',
			run: () => router.push({ pathname: '/flashcards', params: { section: 'review' } })
		}
		: todayTask
			? {
				title: `Start your ${todayTask.durationMinutes}-minute session`,
				detail: todayTask.title,
				icon: 'play-outline',
				run: () => startFocus(todayTask)
			}
			: {
				title: studyNotes.length ? 'Import more study material' : 'Import your first notes',
				detail: 'Use notes, a timetable or a short recording.',
				icon: 'document-text-outline',
				run: () => router.push({ pathname: '/flashcards', params: { section: 'create' } })
			}

	return (
		<SafeAreaView style={styles.root}>
			<WorkspaceBackdrop />
			<ScrollView ref={scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
				<View style={styles.header}>
					<View style={styles.headerCopy}>
						<Text style={styles.date}>{today.toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
						<Text accessibilityRole="header" style={styles.screenTitle}>Today</Text>
					</View>
					<View style={styles.headerActions}>
					<WorkspaceQuickAdd />
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="Settings"
							onPress={() => router.push('/settings')}
							style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
						>
							<Ionicons name="settings-outline" size={20} color={colors.ink} />
						</Pressable>
					</View>
				</View>

				{isAppLoaded && isLibraryLoaded && (
					<View style={styles.nextAction}>
						<Text accessibilityRole="header" style={styles.nextHeading}>Up next</Text>
						<Pressable accessibilityRole="button" accessibilityHint={nextAction.detail} onPress={nextAction.run}
							style={({ pressed }) => [styles.nextButton, pressed && styles.nextPressed]}>
							<Ionicons name={nextAction.icon} size={21} color={colors.onAction} accessible={false} />
							<Text style={styles.nextButtonText}>{nextAction.title}</Text>
							<Ionicons name="arrow-forward" size={18} color={colors.onAction} accessible={false} />
						</Pressable>
						<Text style={styles.nextDetail}>{nextAction.detail}</Text>
					</View>
				)}

				<Pressable accessibilityRole="button" accessibilityLabel="Try the five-minute Biology challenge"
					style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
					onPress={() => router.push('/revision-challenge')}>
					<Ionicons name="flask-outline" size={21} color={colors.primary} accessible={false} />
					<View style={styles.shortcutCopy}>
						<Text style={styles.shortcutTitle}>Try the five-minute challenge</Text>
						<Text style={styles.shortcutDetail}>AQA GCSE Biology · Cell Structure</Text>
					</View>
					<Ionicons name="chevron-forward" size={16} color={colors.inkSoft} accessible={false} />
				</Pressable>

				<TakeResetShortcut source="dashboard" />

				<DashboardFlashcards />

				{hasPendingTask && <DashboardFocusCarousel tasks={pendingTasks} onStart={startFocus} />}

				<FocusDebtCard minutes={focusDebtBalance(blockedApps)} onStart={startRevision} />

				<Pressable accessibilityRole="button" accessibilityLabel="Exam countdown" style={styles.shortcut} onPress={() => router.push('/exam-tracker')}>
					<Ionicons name="calendar-outline" size={20} color={colors.primary} />
					<View style={styles.shortcutCopy}>
						<Text style={styles.shortcutTitle}>{daysToExam === null ? 'Set exam date' : `${daysToExam} ${daysToExam === 1 ? 'day' : 'days'} to your exam`}</Text>
						<Text style={styles.shortcutDetail}>{[examTracker.examName, examTracker.examBoard].filter(Boolean).join(' · ')}</Text>
					</View>
					<Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
				</Pressable>

				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Jump to tasks"
					onPress={openTasks}
					style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
				>
					<Ionicons name="checkbox-outline" size={20} color={colors.primary} />
					<View style={styles.shortcutCopy}>
						<Text style={styles.shortcutTitle}>Tasks</Text>
						<Text style={styles.shortcutDetail}>{pendingTasks.length} pending</Text>
					</View>
					<Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
				</Pressable>

				<View style={styles.section}>
					<View style={styles.sectionHeader}>
						<Text accessibilityRole="header" style={styles.sectionTitle}>Study tools</Text>
						<Pressable
							accessibilityRole="button"
							accessibilityState={{ expanded: showExtraTools }}
							accessibilityLabel={showExtraTools ? 'Fewer tools' : 'More tools'}
							onPress={() => setShowExtraTools((visible) => !visible)}
							style={styles.textButton}
						>
							<Text style={styles.textButtonLabel}>{showExtraTools ? 'Fewer tools' : 'More tools'}</Text>
							<Ionicons name={showExtraTools ? 'chevron-up' : 'chevron-down'} size={14} color={colors.primary} />
						</Pressable>
					</View>
					<View style={styles.toolsGrid}>
						{(showExtraTools ? [...primaryTools, ...extraTools] : primaryTools).map((tool) => (
							<ToolCard key={tool.title} tool={tool} />
						))}
					</View>
				</View>

				<View style={styles.section}>
					<View style={styles.sectionHeader}>
						<Text accessibilityRole="header" style={styles.sectionTitle}>Progress</Text>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="View stats"
							onPress={() => router.push('/stats')}
							style={styles.textButton}
						>
							<Text style={styles.textButtonLabel}>View stats</Text>
							<Ionicons name="chevron-forward" size={14} color={colors.primary} />
						</Pressable>
					</View>
					<View style={styles.progressPanel}>
						<View style={styles.metrics}>
							<View style={styles.metric}>
								<View style={styles.metricLabelRow}>
									<Ionicons name="timer-outline" size={16} color={colors.primary} />
									<Text style={styles.metricLabel}>Focus today</Text>
								</View>
								<Text style={styles.metricValue}>{formatFocusTime(todaySessions?.minutes ?? 0)}</Text>
								<Text style={styles.metricDetail}>
									{todaySessions?.sessions ?? 0} {todaySessions?.sessions === 1 ? 'session' : 'sessions'} logged
								</Text>
							</View>
							<View style={styles.metric}>
								<View style={styles.metricLabelRow}>
									<Ionicons name="flame-outline" size={16} color={colors.primary} />
									<Text style={styles.metricLabel}>Focus streak</Text>
								</View>
								<Text style={styles.metricValue}>{daysConsecutive} {daysConsecutive === 1 ? 'day' : 'days'}</Text>
								<Text style={styles.metricDetail}>Consecutive days</Text>
							</View>
						</View>
						<View style={styles.completion}>
							<View style={styles.completionRow}>
								<Text style={styles.metricLabel}>Tasks complete</Text>
								<Text style={styles.metricLabel}>{tasks.length ? `${completedCount} of ${tasks.length}` : 'No tasks yet'}</Text>
							</View>
							<View
								accessibilityRole="progressbar"
								accessibilityLabel="Tasks complete"
								accessibilityValue={{ min: 0, max: 100, now: Math.round(taskCompletion) }}
								aria-valuemin={0}
								aria-valuemax={100}
								aria-valuenow={Math.round(taskCompletion)}
								style={styles.progressTrack}
							>
								<View style={[styles.progressFill, { width: `${taskCompletion}%` }]} />
							</View>
						</View>
					</View>
				</View>

				<View style={styles.section} onLayout={({ nativeEvent }) => { taskSectionY.current = nativeEvent.layout.y }}>
					<View style={styles.sectionHeader}>
						<Text accessibilityRole="header" style={styles.sectionTitle}>Tasks</Text>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="Add task"
							onPress={() => router.push('/modal')}
							style={styles.textButton}
						>
							<Ionicons name="add" size={17} color={colors.primary} />
							<Text style={styles.textButtonLabel}>Add task</Text>
						</Pressable>
					</View>
					<View style={styles.filterRow}>
						{taskFilters.map(({ value, label }) => (
							<Pressable
								key={value}
								accessibilityRole="button"
								accessibilityState={{ selected: taskFilter === value }}
								onPress={() => setTaskFilter(value)}
								style={[styles.filter, taskFilter === value && styles.filterSelected]}
							>
								<Text style={[styles.filterLabel, taskFilter === value && styles.filterLabelSelected]}>{label}</Text>
							</Pressable>
						))}
					</View>
					<View style={styles.taskList}>
						{filteredTasks.length === 0 && (
							<Text style={styles.noTasks}>
								{tasks.length === 0 ? 'Add a task to plan your first focus block.' : taskFilter === 'completed' ? 'No tasks completed yet.' : 'All tasks are complete.'}
							</Text>
						)}
						{filteredTasks.map((task) => (
							<View key={task.id} style={styles.taskRow}>
								<Pressable
									accessibilityRole="checkbox"
									accessibilityLabel={task.title}
									accessibilityState={{ checked: task.isCompleted }}
									onPress={() => toggleTaskCompletion(task.id)}
									style={styles.taskCheck}
								>
									<Ionicons
										name={task.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
										size={22}
										color={task.isCompleted ? colors.primary : colors.inkSoft}
									/>
									<View style={styles.taskCopy}>
										<Text style={[styles.taskTitle, task.isCompleted && styles.taskDone]}>{task.title}</Text>
										<Text style={styles.taskDetail}>
											{task.durationMinutes} min · {task.priority}
											{task.breakdownSteps?.length ? ` · ${task.breakdownSteps.length} steps` : ''}
										</Text>
									</View>
								</Pressable>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel={`Edit ${task.title}`}
									onPress={() => router.push({ pathname: '/modal', params: { editId: task.id } })}
									style={styles.taskAction}
								>
									<Ionicons name="create-outline" size={18} color={colors.inkSoft} />
								</Pressable>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel={`Delete ${task.title}`}
									onPress={() => confirmDelete(task.id, task.title)}
									style={styles.taskAction}
								>
									<Ionicons name="trash-outline" size={17} color={colors.danger} />
								</Pressable>
							</View>
						))}
					</View>
				</View>
			</ScrollView>
		</SafeAreaView>
	)
}

const styles = StyleSheet.create({
	root: { flex: 1, backgroundColor: colors.canvas },
	content: { ...workspaceContent, gap: 20 },
	header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
	headerCopy: { flex: 1, minWidth: 0 },
	date: { color: colors.inkSoft, fontSize: 13, fontWeight: '600', marginBottom: 3 },
	screenTitle: { ...workspaceHeading, fontSize: 45, lineHeight: 50 },
	headerActions: { flexDirection: 'row', alignItems: 'center', gap: 9 },
	iconButton: {
		width: 44,
		height: 44,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.surface,
		alignItems: 'center',
		justifyContent: 'center'
	},
	pressed: { backgroundColor: colors.surfaceRaised },
	nextAction: { gap: 9, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
	nextHeading: { ...workspaceHeading, fontSize: 22, lineHeight: 27 },
	nextButton: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 9, backgroundColor: colors.action },
	nextPressed: { opacity: 0.85 },
	nextButtonText: { flex: 1, color: colors.onAction, fontSize: 16, fontWeight: '800' },
	nextDetail: { color: colors.inkSoft, fontSize: 13, paddingHorizontal: 3 },
	shortcut: {
		minWidth: 0,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 9,
		backgroundColor: colors.surface,
		borderColor: colors.border,
		borderWidth: 1,
		borderRadius: 17,
		paddingHorizontal: 13,
		paddingVertical: 12
	},
	shortcutCopy: { flex: 1 },
	shortcutTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', marginBottom: 3 },
	shortcutDetail: { color: colors.inkSoft, fontSize: 12, lineHeight: 17 },
	section: { gap: 9 },
	sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
	sectionTitle: { ...workspaceHeading, fontSize: 26, lineHeight: 32 },
	textButton: { minHeight: 44, flexDirection: 'row', gap: 4, alignItems: 'center', paddingHorizontal: 4 },
	textButtonLabel: { color: colors.primary, fontSize: 13, fontWeight: '700' },
	toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
	toolCard: {
		flexBasis: '47%',
		flexGrow: 1,
		minWidth: 0,
		padding: 12,
		borderRadius: 17,
		borderColor: colors.border,
		borderWidth: 1,
		backgroundColor: colors.surface
	},
	toolTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 },
	toolIcon: {
		width: 30,
		height: 30,
		borderRadius: 10,
		backgroundColor: colors.primarySoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	toolTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', marginBottom: 3 },
	toolDescription: { color: colors.inkSoft, fontSize: 12, lineHeight: 17 },
	progressPanel: {
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 21,
		padding: 14,
		gap: 15
	},
	metrics: { flexDirection: 'row', gap: 10 },
	metric: { flex: 1, minWidth: 0, borderRadius: 13, backgroundColor: colors.surfaceSoft, padding: 10 },
	metricLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 5 },
	metricLabel: { color: colors.inkSoft, fontSize: 12, fontWeight: '600', flexShrink: 1 },
	metricValue: { color: colors.ink, fontSize: 23, fontWeight: '700', fontVariant: ['tabular-nums'] },
	metricDetail: { color: colors.inkSoft, fontSize: 12, lineHeight: 17, marginTop: 3 },
	completion: { gap: 7 },
	completionRow: { flexDirection: 'row', justifyContent: 'space-between' },
	progressTrack: { height: 6, borderRadius: 999, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
	progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 },
	filterRow: { flexDirection: 'row', gap: 7 },
	filter: {
		minHeight: 44,
		paddingHorizontal: 15,
		justifyContent: 'center',
		borderRadius: 999,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.surface
	},
	filterSelected: { backgroundColor: colors.action },
	filterLabel: { fontSize: 12, color: colors.inkSoft, fontWeight: '700' },
	filterLabelSelected: { color: colors.onAction },
	taskList: { gap: 8 },
	noTasks: { padding: 15, color: colors.inkSoft, fontSize: 13, lineHeight: 18 },
	taskRow: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: colors.surface,
		borderRadius: 15,
		borderWidth: 1,
		borderColor: colors.border,
		paddingRight: 3
	},
	taskCheck: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11, minHeight: 54 },
	taskCopy: { flex: 1, minWidth: 0 },
	taskTitle: { color: colors.ink, fontSize: 14, lineHeight: 19, fontWeight: '700' },
	taskDone: { color: colors.inkSoft, textDecorationLine: 'line-through' },
	taskDetail: { color: colors.inkSoft, fontSize: 12, lineHeight: 17, marginTop: 3 },
	taskAction: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }
})
