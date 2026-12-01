import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	Pressable,
	Switch,
	TextInput,
	ActivityIndicator,
	Alert,
	type TextStyle,
	type ViewStyle
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'

import { workspaceColors as colors, workspaceContent, workspaceGradients, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme'
import { DEFAULT_TRACK_ID, LEARNING_TRACKS, type LearningTrackId } from '@/constants/learning'
import { generateAIBreakdown, type BreakdownResult } from '@/lib/ai-breakdown'
import { useAppContext, type Task } from '../../context/AppContext'
import { useMarketContext } from '../../context/MarketContext'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { WorkspaceHeaderActions } from '@/components/workspace-header-actions'
import { SectionAccordion } from '@/components/section-accordion'
import { TakeResetShortcut } from '@/components/take-reset-shortcut'
import { AgeGateModal } from '@/components/age-gate-modal'
import { fetchTaraCapabilities, readTaraSession, startTaraPreviewSession, type TaraAgeBand } from '@/lib/tara-api'

type RoutineItem = {
	id: string
	title: string
	time: string
	active: boolean
	icon: React.ComponentProps<typeof Ionicons>['name']
}

type RhythmView = 'overview' | 'planner' | 'tasks'

type PlannerPreview = {
	breakdown: BreakdownResult
	savedCount: number
	alreadySaved: boolean
	reviewDeckId?: string
}

const INITIAL_ROUTINES: RoutineItem[] = [
	{
		id: 'r1',
		title: 'Deep work block',
		time: '09:00 AM - 12:00 PM',
		active: true,
		icon: 'briefcase-outline'
	},
	{
		id: 'r2',
		title: 'Movement reset',
		time: '05:30 PM - 07:00 PM',
		active: true,
		icon: 'barbell-outline'
	}
]

function getRoutineDescription(title: string) {
	const lower = title.toLowerCase()
	if (lower.includes('deep work')) {
		return 'Protected time for hard thinking, quiet execution, and meaningful output.'
	}
	if (lower.includes('movement')) {
		return 'Reset your body, shake off mental drag, and come back with cleaner energy.'
	}
	return 'A small repeatable block that keeps your day from drifting.'
}

export default function RoutinesScreen() {
	const { tasks, addTask, toggleTaskCompletion } = useAppContext()
	const { savePlannerCards } = useMarketContext()
	const { queue } = useLocalSearchParams<{ queue?: string }>()

	const [routines, setRoutines] = useState(INITIAL_ROUTINES)
	const [taskInput, setTaskInput] = useState('')
	const [studyNotes, setStudyNotes] = useState('')
	const [selection, setSelection] = useState<{ request?: string; view: RhythmView }>({ view: 'overview' })
	const rhythmView = selection.request === queue ? selection.view : queue ? 'tasks' : 'overview'
	const setRhythmView = (view: RhythmView) => setSelection({ request: queue, view })
	const [selectedTrackId, setSelectedTrackId] = useState<LearningTrackId>(DEFAULT_TRACK_ID)
	const [isBreakingDown, setIsBreakingDown] = useState(false)
	const [preview, setPreview] = useState<PlannerPreview>()
	const [plannerError, setPlannerError] = useState('')
	const [showAgeGate, setShowAgeGate] = useState(false)
	const activeRequest = useRef<symbol | null>(null)

	useEffect(() => () => {
		activeRequest.current = null
	}, [])

	const selectedTrack = useMemo(
		() => LEARNING_TRACKS.find((track) => track.id === selectedTrackId) ?? LEARNING_TRACKS[0],
		[selectedTrackId]
	)

	const pendingTasks = useMemo(() => tasks.filter((task) => !task.isCompleted), [tasks])
	const activeRoutineCount = useMemo(() => routines.filter((routine) => routine.active).length, [routines])
	const nextTaskPreview = pendingTasks[0]?.title ?? 'No task queued yet'

	const startFocus = (task: Task) => {
		router.push({
			pathname: '/pomodoro',
			params: { start: String(Date.now()), minutes: String(task.durationMinutes), subject: task.title, taskId: task.id }
		})
	}

	const toggleRoutine = (id: string) => {
		setRoutines((prev) =>
			prev.map((routine) => (routine.id === id ? { ...routine, active: !routine.active } : routine))
		)
	}

	const resetPlannerPreview = () => {
		activeRequest.current = null
		setIsBreakingDown(false)
		setPreview(undefined)
		setPlannerError('')
	}

	const handleBreakDown = async (verifiedAge?: TaraAgeBand) => {
		if (activeRequest.current) return
		const cleaned = taskInput.trim()
		if (!cleaned) {
			Alert.alert('Add a topic first', 'Type a chapter or topic before using AI breakdown.')
			return
		}

		const request = Symbol()
		activeRequest.current = request
		setIsBreakingDown(true)
		setPreview(undefined)
		setPlannerError('')
		try {
			if (!await readTaraSession()) {
				const controller = new AbortController()
				const timeout = setTimeout(() => controller.abort(), 8000)
				try {
					const capabilities = await fetchTaraCapabilities(controller.signal).catch(() => undefined)
					if (activeRequest.current !== request) return
					if (capabilities?.localPreview && capabilities.providers.length) {
						if (!verifiedAge) {
							setShowAgeGate(true)
							return
						}
						if (verifiedAge === '13-15') {
							setPlannerError('Live Tara planning is available from age 16. You can still add your task.')
							return
						}
						await startTaraPreviewSession(verifiedAge, controller.signal)
					}
				} finally {
					clearTimeout(timeout)
				}
			}
			if (activeRequest.current !== request) return
			const breakdown = await generateAIBreakdown({
				task: cleaned,
				studyNotes: studyNotes.trim(),
				includeStudyCards: true,
				trackId: selectedTrackId,
				objective: selectedTrack.goal,
				durationMinutes: 30,
				maxSteps: 5
			})
			if (activeRequest.current !== request) return
			const saved = breakdown.cardBatch
				? savePlannerCards(breakdown.cardBatch, selectedTrackId)
				: undefined
			setPreview({
				breakdown,
				savedCount: saved?.added.length ?? 0,
				alreadySaved: saved?.alreadySaved ?? false,
				reviewDeckId: saved?.deckId
			})
		} catch {
			if (activeRequest.current === request) {
				setPlannerError('The planner hit a problem. Your task and notes are still here. Try again.')
			}
		} finally {
			if (activeRequest.current === request) {
				activeRequest.current = null
				setIsBreakingDown(false)
			}
		}
	}

	const handleRegularAdd = () => {
		const cleaned = taskInput.trim()
		if (!cleaned) return

		addTask(cleaned, 'Medium Priority', 30, {
			source: 'manual',
			notes: `Added from Rhythm (${selectedTrack.label}).`
		})
		setTaskInput('')
		setStudyNotes('')
		resetPlannerPreview()
	}

	const handleAddBreakdownTasks = () => {
		const cleaned = taskInput.trim()
		const breakdown = preview?.breakdown
		if (!cleaned || !breakdown?.steps.length) {
			Alert.alert('Generate first', 'Create an AI breakdown before adding plan tasks.')
			return
		}

		const source = breakdown.source === 'ai' ? 'ai' : 'manual'
		addTask(cleaned, 'High Priority', 45, {
			source,
			breakdownSteps: breakdown.steps,
			notes: `${breakdown.note} Track: ${selectedTrack.label}`,
			reviewDeckId: preview?.reviewDeckId
		})

		breakdown.steps.forEach((step, index) => {
			addTask(`${index + 1}. ${step}`, 'Medium Priority', 20, {
				source,
				notes: `Sub-task from: ${cleaned}`
			})
		})

		setTaskInput('')
		setStudyNotes('')
		resetPlannerPreview()
	}

	return (
		<SafeAreaView style={styles.container}>
			<WorkspaceBackdrop />
			<AgeGateModal
				visible={showAgeGate}
				onClose={() => setShowAgeGate(false)}
				onVerified={(_, age) => {
					setShowAgeGate(false)
					void handleBreakDown(age)
				}}
			/>
			<ScrollView
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
				scrollEventThrottle={16}
				keyboardShouldPersistTaps="handled"
			>
				<View style={styles.header}>
					<View style={styles.headerRow}>
						<View style={styles.headerCopy}>
							<Text accessibilityRole="header" style={styles.headerTitle}>Rhythm</Text>
							<Text style={styles.headerSubtitle}>
								Plan routines and break study tasks into steps.
							</Text>
						</View>
						<WorkspaceHeaderActions />
					</View>
				</View>

				<View style={styles.viewSwitchRow}>
					<Pressable
						style={[styles.viewChip, rhythmView === 'overview' && styles.viewChipActive]}
						onPress={() => setRhythmView('overview')}
					>
						<Text style={[styles.viewChipText, rhythmView === 'overview' && styles.viewChipTextActive]}>
							Overview
						</Text>
					</Pressable>
					<Pressable
						style={[styles.viewChip, rhythmView === 'planner' && styles.viewChipActive]}
						onPress={() => setRhythmView('planner')}
					>
						<Text style={[styles.viewChipText, rhythmView === 'planner' && styles.viewChipTextActive]}>
							Planner
						</Text>
					</Pressable>
					<Pressable
						style={[styles.viewChip, rhythmView === 'tasks' && styles.viewChipActive]}
						onPress={() => setRhythmView('tasks')}
					>
						<Text style={[styles.viewChipText, rhythmView === 'tasks' && styles.viewChipTextActive]}>Tasks</Text>
					</Pressable>
				</View>

				<View style={styles.resetShortcut}>
					<TakeResetShortcut source="rhythms" />
				</View>

				{rhythmView === 'overview' && (
					<>
						<View style={styles.flowHeroCard}>
							<View style={styles.flowHeroGlowPrimary} />
							<View style={styles.flowHeroGlowSecondary} />
							<LinearGradient
								colors={workspaceGradients.accent}
								style={[StyleSheet.absoluteFill, { borderRadius: 28 }]}
							/>
							<Text style={styles.flowHeroTitle}>
								Plan your focus blocks
							</Text>
							<View style={styles.flowSignalRow}>
								<View style={styles.flowSignalChip}>
									<Ionicons name="layers-outline" size={14} color={colors.primary} />
									<Text style={styles.flowSignalChipText}>{selectedTrack.label}</Text>
								</View>
								<View style={styles.flowSignalChip}>
									<Ionicons name="play-forward-outline" size={14} color={colors.primary} />
									<Text style={styles.flowSignalChipText}>{selectedTrack.rhythmTemplate[0]}</Text>
								</View>
							</View>
							<View style={styles.flowStatsRow}>
								<View style={styles.flowStatCard}>
									<Text style={styles.flowStatLabel}>Active blocks</Text>
									<Text style={styles.flowStatValue}>{activeRoutineCount}</Text>
									<Text style={styles.flowStatFoot}>enabled</Text>
								</View>
								<View style={styles.flowStatCard}>
									<Text style={styles.flowStatLabel}>Pending tasks</Text>
									<Text style={styles.flowStatValue}>{pendingTasks.length}</Text>
									<Text style={styles.flowStatFoot}>to do</Text>
								</View>
								<View style={styles.flowStatCard}>
									<Text style={styles.flowStatLabel}>Blueprint steps</Text>
									<Text style={styles.flowStatValue}>{selectedTrack.rhythmTemplate.length}</Text>
									<Text style={styles.flowStatFoot}>for this track</Text>
								</View>
							</View>
							<View style={styles.flowHeroActions}>
								<Pressable style={styles.flowHeroPrimaryAction} onPress={() => setRhythmView('planner')}>
									<Ionicons name="sparkles-outline" size={14} color={colors.ink} />
									<Text style={styles.flowHeroPrimaryActionText}>Open AI planner</Text>
								</Pressable>
								<Pressable style={styles.flowHeroSecondaryAction} onPress={() => setRhythmView('tasks')}>
									<Ionicons name="list-outline" size={14} color={colors.ink} />
									<Text style={styles.flowHeroSecondaryActionText}>Task queue</Text>
								</Pressable>
							</View>
						</View>

						<SectionAccordion
							title="Study Track"
							subtitle="Match the day to your current learning mode and keep the first move obvious."
							containerStyle={styles.timelineSection}
							headerStyle={styles.sectionAccordionHeader}
							contentStyle={styles.sectionAccordionContent}
							titleStyle={styles.sectionAccordionTitle}
							subtitleStyle={styles.sectionAccordionSubtitle}
						>
							<ScrollView
								horizontal
								showsHorizontalScrollIndicator={false}
								contentContainerStyle={styles.trackChipRow}
							>
								{LEARNING_TRACKS.map((track) => {
									const isActive = selectedTrackId === track.id
									return (
										<Pressable
											key={track.id}
											style={[styles.trackChip, isActive && styles.trackChipActive]}
											onPress={() => {
												setSelectedTrackId(track.id)
												resetPlannerPreview()
											}}
										>
											<Text style={[styles.trackChipText, isActive && styles.trackChipTextActive]}>
												{track.label}
											</Text>
										</Pressable>
									)
								})}
							</ScrollView>
							<View style={styles.trackContextCard}>
								<Text style={styles.trackContextTitle}>{selectedTrack.audience}</Text>
								<Text style={styles.trackContextBody}>{selectedTrack.goal}</Text>
								<View style={styles.trackQuickStats}>
									<View style={styles.trackQuickStat}>
										<Text style={styles.trackQuickStatLabel}>Next task</Text>
										<Text style={styles.trackQuickStatValue} numberOfLines={1}>
											{nextTaskPreview}
										</Text>
									</View>
									<View style={styles.trackQuickStat}>
										<Text style={styles.trackQuickStatLabel}>Today starts with</Text>
										<Text style={styles.trackQuickStatValue} numberOfLines={1}>
											{selectedTrack.rhythmTemplate[0]}
										</Text>
									</View>
								</View>
								<Pressable style={styles.trackContextButton} onPress={() => setRhythmView('planner')}>
									<Ionicons name="sparkles-outline" size={14} color={colors.ink} />
									<Text style={styles.trackContextButtonText}>Use this track in AI planner</Text>
								</Pressable>
								<Pressable style={styles.trackContextButton} onPress={() => router.push({ pathname: '/study-library', params: { track: selectedTrackId } })}>
									<Ionicons name="book-outline" size={14} color={colors.ink} />
									<Text style={styles.trackContextButtonText}>Browse notes and lessons</Text>
								</Pressable>
							</View>
						</SectionAccordion>

						<SectionAccordion
							title="Daily Blueprint"
							subtitle="A repeatable focus loop you can collapse when you just need the essentials."
							containerStyle={styles.timelineSection}
							headerStyle={styles.sectionAccordionHeader}
							contentStyle={styles.sectionAccordionContent}
							titleStyle={styles.sectionAccordionTitle}
							subtitleStyle={styles.sectionAccordionSubtitle}
						>
							<View style={styles.blueprintCard}>
								<LinearGradient
									colors={workspaceGradients.card}
									style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
								/>
								<Text style={styles.blueprintTitle}>A clean repeatable loop for {selectedTrack.label}</Text>
								<Text style={styles.blueprintBody}>
									Run these in order so you move from learning to recall to execution without guessing what comes
									next.
								</Text>
								<View style={styles.blueprintSteps}>
									{selectedTrack.rhythmTemplate.map((item, index) => (
										<View key={`${item}-${index}`} style={styles.blueprintStepRow}>
											<View style={styles.blueprintStepIndexWrap}>
												<Text style={styles.blueprintStepIndex}>{index + 1}</Text>
											</View>
											<Text style={styles.blueprintStepText}>{item}</Text>
										</View>
									))}
								</View>
							</View>
						</SectionAccordion>

						<SectionAccordion
							title="Time Blocks"
							subtitle="See your protected blocks without carrying all the vertical weight all the time."
							containerStyle={styles.timelineSection}
							headerStyle={styles.sectionAccordionHeader}
							contentStyle={styles.sectionAccordionContent}
							titleStyle={styles.sectionAccordionTitle}
							subtitleStyle={styles.sectionAccordionSubtitle}
						>
							<View style={styles.timelineContainer}>
								{routines.map((routine, index) => (
									<View key={routine.id} style={styles.timelineRow}>
										<View style={styles.timelineLeftPath}>
											<View style={[styles.timelineDot, routine.active && styles.timelineDotActive]} />
											{index !== routines.length - 1 && <View style={styles.timelineLine} />}
										</View>

										<View style={[styles.routineCard, routine.active && styles.routineCardActive]}>
											<View style={[styles.routineAccent, routine.active && styles.routineAccentActive]} />
											<LinearGradient
												colors={
													routine.active
														? workspaceGradients.accent
														: workspaceGradients.card
												}
												style={[StyleSheet.absoluteFill, { borderRadius: 20 }]}
											/>
											<View style={styles.routineTopRow}>
												<View style={styles.routineIconWrap}>
													<Ionicons name={routine.icon} size={16} color={colors.primary} />
												</View>
												<View style={styles.routineTextWrap}>
													<Text style={styles.routineTitle}>{routine.title}</Text>
													<Text style={styles.routineTime}>{routine.time}</Text>
												</View>
												<View style={[styles.routineBadge, routine.active && styles.routineBadgeActive]}>
													<Text style={[styles.routineBadgeText, routine.active && styles.routineBadgeTextActive]}>
														{routine.active ? 'Protected' : 'Paused'}
													</Text>
												</View>
												<Switch
													trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
													thumbColor={colors.ink}
													onValueChange={() => toggleRoutine(routine.id)}
													value={routine.active}
												/>
											</View>
											<Text style={styles.routineBody}>{getRoutineDescription(routine.title)}</Text>
										</View>
									</View>
								))}
							</View>
						</SectionAccordion>
						<Pressable style={styles.modeJumpButton} onPress={() => setRhythmView('planner')}>
							<Ionicons name="sparkles-outline" size={14} color={colors.ink} />
							<Text style={styles.modeJumpText}>Open AI planner</Text>
						</Pressable>
					</>
				)}

				{rhythmView === 'planner' && (
					<>
						<View style={styles.taskInputSection}>
							<LinearGradient
								colors={workspaceGradients.card}
								style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
							/>
							<Text style={styles.inputEyebrow}>AI STUDY PLANNER</Text>
							<Text style={styles.inputSubtitle}>Current track: {selectedTrack.label}</Text>
							<TextInput
								style={styles.textInput}
								accessibilityLabel="Study task or topic"
								placeholder="e.g., Revise osmosis for GCSE Biology"
								placeholderTextColor={colors.inkSoft}
								value={taskInput}
								maxLength={240}
								onChangeText={(value) => {
									setTaskInput(value)
									resetPlannerPreview()
								}}
							/>
							<TextInput
								accessibilityLabel="Optional study notes"
								style={[styles.textInput, styles.notesInput]}
								placeholder="Paste a short excerpt from your notes (optional)"
								placeholderTextColor={colors.inkSoft}
								value={studyNotes}
								multiline
								maxLength={900}
								onChangeText={(value) => {
									setStudyNotes(value)
									resetPlannerPreview()
								}}
							/>
							<View style={styles.inputActionRow}>
								<Pressable accessibilityRole="button" style={styles.addBtn} onPress={handleRegularAdd}>
									<Text style={styles.addBtnText}>Add Task</Text>
								</Pressable>
								<Pressable accessibilityRole="button" accessibilityState={{ busy: isBreakingDown }} style={styles.aiBtn} onPress={() => void handleBreakDown()} disabled={isBreakingDown}>
									<LinearGradient
										colors={workspaceGradients.button}
										style={[StyleSheet.absoluteFill, { borderRadius: 14 }]}
									/>
									{isBreakingDown ? (
										<>
											<ActivityIndicator size="small" color={colors.onAction} />
											<Text style={styles.aiBtnText}>Planning…</Text>
										</>
									) : (
										<>
											<Ionicons name="sparkles" size={14} color={colors.onAction} />
											<Text style={styles.aiBtnText}>Break It Down</Text>
										</>
									)}
								</Pressable>
							</View>
							{isBreakingDown ? <Text accessibilityLiveRegion="polite" style={styles.plannerStatus}>Tara is preparing your plan and study cards.</Text> : null}
							{plannerError ? <Text accessibilityRole="alert" style={styles.plannerStatus}>{plannerError}</Text> : null}
						</View>

						{preview && preview.breakdown.steps.length > 0 && (
							<View style={styles.aiPreviewCard}>
								<View style={styles.aiPreviewHeader}>
									<View style={styles.aiPreviewHeaderLeft}>
										<Ionicons name="flash-outline" size={18} color={colors.primary} />
										<Text style={styles.aiPreviewTitle}>{preview.breakdown.source === 'ai' ? 'Study plan ready' : 'Suggested plan'}</Text>
									</View>
									<Text style={styles.aiSourceText}>{preview.breakdown.source === 'ai' ? 'Live AI' : 'Offline'}</Text>
								</View>
								<Text style={styles.aiPreviewBody}>{preview.breakdown.note}</Text>

								<View style={styles.aiStepsList}>
									{preview.breakdown.steps.map((step, index) => (
										<View key={`${step}-${index}`} style={styles.aiStepRow}>
											<View style={styles.aiStepIndexWrap}>
												<Text style={styles.aiStepIndex}>{index + 1}</Text>
											</View>
											<Text style={styles.aiStepText}>{step}</Text>
										</View>
									))}
								</View>

								{preview.savedCount > 0 || preview.alreadySaved ? (
									<Pressable
										accessibilityRole="button"
										style={styles.savedCardsButton}
										onPress={() => router.push({
											pathname: '/flashcards',
											params: preview.reviewDeckId ? { deckId: preview.reviewDeckId } : {}
										})}
									>
										<Ionicons name="layers-outline" size={19} color={colors.primary} />
										<View style={styles.savedCardsCopy}>
											<Text style={styles.savedCardsTitle}>
												{preview.savedCount > 0
													? `${preview.savedCount} ${preview.savedCount === 1 ? 'study card' : 'study cards'} saved`
													: 'Study cards already in your library'}
											</Text>
											<Text style={styles.savedCardsDetail}>
												{preview.breakdown.cardBatch?.source === 'notes' ? 'From your notes · '
													: preview.breakdown.cardBatch?.source === 'lesson' ? 'From an in-app lesson · '
														: 'AI-generated · '}
												Review study cards
											</Text>
										</View>
										<Ionicons name="chevron-forward" size={15} color={colors.primary} />
									</Pressable>
								) : (
									<Text style={styles.aiPreviewBody}>
										{preview.breakdown.cardBatch
											? 'The cards could not be saved. Try again.'
											: preview.breakdown.source === 'ai'
												? 'Add a specific revision topic or paste your notes to make study cards.'
												: 'Live AI is unavailable. You can still add these suggested steps to your tasks.'}
									</Text>
								)}

								<Pressable style={styles.addPlanButton} onPress={handleAddBreakdownTasks}>
									<Ionicons name="add-circle-outline" size={16} color={colors.ink} />
									<Text style={styles.addPlanButtonText}>Add plan to To-Do</Text>
								</Pressable>
							</View>
						)}
						<Pressable style={styles.modeJumpButton} onPress={() => setRhythmView('tasks')}>
							<Ionicons name="checkbox-outline" size={14} color={colors.ink} />
							<Text style={styles.modeJumpText}>View task queue</Text>
						</Pressable>
					</>
				)}

				{rhythmView === 'tasks' && (
					<View style={styles.timelineSection}>
						<Text style={styles.sectionEyebrow}>UPCOMING TASKS</Text>
						{pendingTasks.map((task, index) => (
							<View key={task.id} style={styles.timelineRow}>
								<View style={styles.timelineLeftPath}>
									<View style={styles.timelineTaskDot} />
									{index !== pendingTasks.length - 1 && <View style={styles.timelineTaskLine} />}
								</View>

								<View style={styles.taskItemCard}>
									<LinearGradient
										colors={workspaceGradients.card}
										style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
									/>
									<Pressable accessibilityRole="button" accessibilityLabel={`Complete ${task.title}`}
										style={styles.taskComplete} onPress={() => toggleTaskCompletion(task.id)}>
										<Ionicons name="ellipse-outline" size={20} color={colors.inkSoft} />
										<View style={styles.taskTextCol}>
											<Text style={styles.taskItemTitle}>{task.title}</Text>
											<Text style={styles.taskItemMeta}>
												{task.durationMinutes}m
												{task.breakdownSteps?.length ? ` • ${task.breakdownSteps.length} steps` : ''}
											</Text>
											{task.dueDate && task.scheduledTime && (
												<Text style={styles.taskItemMeta}>{task.dueDate.split('-').reverse().join('/')} · {task.scheduledTime}</Text>
											)}
										</View>
									</Pressable>
									<Pressable accessibilityRole="button" accessibilityLabel={`Start focus for ${task.title}`}
										style={styles.taskStart} onPress={() => startFocus(task)}>
										<Ionicons name="play" size={16} color={colors.onAction} />
									</Pressable>
								</View>
							</View>
						))}

						{pendingTasks.length === 0 && (
							<Text style={styles.emptyTasksText}>
								No tasks planned. Use AI breakdown to start your next block.
							</Text>
						)}
					</View>
				)}
			</ScrollView>

		</SafeAreaView>
	)
}

const styles = createCompactStyles({
	container: { flex: 1, backgroundColor: colors.canvas },
	scrollContent: {
		...workspaceContent
	},
	header: { marginBottom: 20 },
	headerRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 12
	},
	headerCopy: {
		flex: 1
	},
	headerTitle: { ...workspaceHeading, marginBottom: 4 },
	headerSubtitle: { color: colors.inkSoft, fontSize: 15, lineHeight: 22, maxWidth: '92%' },
	viewSwitchRow: {
		flexDirection: 'row',
		gap: 8,
		marginBottom: 14,
		padding: 5,
		borderRadius: 18,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border
	},
	viewChip: {
		flex: 1,
		borderRadius: 14,
		borderWidth: 1,
		borderColor: 'transparent',
		backgroundColor: 'transparent',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 10
	},
	viewChipActive: {
		backgroundColor: colors.surfaceRaised,
		borderColor: colors.border,
		...shadows.soft
	},
	viewChipText: {
		color: colors.inkSoft,
		fontSize: 12,
		fontWeight: '700'
	},
	viewChipTextActive: {
		color: colors.ink,
		fontWeight: '800'
	},
	flowHeroCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 28,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 20,
		marginBottom: 20,
		...shadows.soft
	},
	flowHeroGlowPrimary: {
		position: 'absolute',
		top: -52,
		right: -26,
		width: 150,
		height: 150,
		borderRadius: 75,
		backgroundColor: colors.primarySoft
	},
	flowHeroGlowSecondary: {
		position: 'absolute',
		bottom: -58,
		left: -24,
		width: 132,
		height: 132,
		borderRadius: 66,
		backgroundColor: colors.primarySoft
	},
	flowHeroTitle: {
		...workspaceHeading,
		fontSize: 29,
		lineHeight: 35,
		marginBottom: 8
	},
	flowSignalRow: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 8,
		marginBottom: 16
	},
	flowSignalChip: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		borderRadius: 999,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 10,
		paddingVertical: 7
	},
	flowSignalChipText: {
		color: colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	flowStatsRow: {
		flexDirection: 'row',
		gap: 8
	},
	flowStatCard: {
		flex: 1,
		borderRadius: 18,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 10,
		paddingVertical: 10
	},
	flowStatLabel: {
		color: colors.inkSoft,
		fontSize: 10,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 4
	},
	flowStatValue: {
		color: colors.ink,
		fontSize: 20,
		fontWeight: '900',
		marginBottom: 2
	},
	flowStatFoot: {
		color: colors.primary,
		fontSize: 11,
		fontWeight: '700',
		lineHeight: 14
	},
	flowHeroActions: {
		flexDirection: 'row',
		gap: 8,
		marginTop: 14
	},
	flowHeroPrimaryAction: {
		flex: 0.58,
		borderRadius: 14,
		backgroundColor: colors.primarySoft,
		borderWidth: 1,
		borderColor: colors.border,
		paddingVertical: 12,
		alignItems: 'center',
		justifyContent: 'center',
		flexDirection: 'row',
		gap: 6
	},
	flowHeroSecondaryAction: {
		flex: 0.42,
		borderRadius: 14,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingVertical: 12,
		alignItems: 'center',
		justifyContent: 'center',
		flexDirection: 'row',
		gap: 6
	},
	flowHeroPrimaryActionText: {
		color: colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	flowHeroSecondaryActionText: {
		color: colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	sectionEyebrow: {
		color: colors.inkSoft,
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1.2,
		marginBottom: 12
	},
	timelineSection: { marginBottom: 22 },
	sectionAccordionHeader: {
		marginBottom: 10
	},
	sectionAccordionContent: {
		gap: 0
	},
	sectionAccordionTitle: {
		fontSize: 18,
		fontWeight: '800'
	},
	sectionAccordionSubtitle: {
		fontSize: 13,
		lineHeight: 19
	},
	trackChipRow: { paddingRight: 12, gap: 8 },
	trackChip: {
		borderRadius: 999,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.surface,
		paddingHorizontal: 14,
		paddingVertical: 8
	},
	trackChipActive: {
		backgroundColor: colors.primary,
		borderColor: 'transparent'
	},
	trackChipText: {
		color: colors.inkSoft,
		fontSize: 13,
		fontWeight: '700'
	},
	trackChipTextActive: {
		color: colors.onPrimary
	},
	trackContextCard: {
		marginTop: 12,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.surface,
		padding: 16,
		...shadows.soft
	},
	trackContextTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginBottom: 6 },
	trackContextBody: { color: colors.inkSoft, fontSize: 13, lineHeight: 20, marginBottom: 12 },
	trackQuickStats: {
		gap: 8,
		marginBottom: 12
	},
	trackQuickStat: {
		borderRadius: 16,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 12,
		paddingVertical: 10
	},
	trackQuickStatLabel: {
		color: colors.inkSoft,
		fontSize: 10,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 4
	},
	trackQuickStatValue: {
		color: colors.ink,
		fontSize: 13,
		fontWeight: '800'
	},
	trackContextButton: {
		alignSelf: 'flex-start',
		borderRadius: 999,
		backgroundColor: colors.primarySoft,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 12,
		paddingVertical: 9,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6
	},
	trackContextButtonText: { color: colors.ink, fontSize: 12, fontWeight: '800' },
	blueprintCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 24,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 18,
		...shadows.soft
	},
	blueprintTitle: {
		color: colors.ink,
		fontSize: 18,
		fontWeight: '900',
		lineHeight: 24,
		marginBottom: 6
	},
	blueprintBody: {
		color: colors.inkSoft,
		fontSize: 13,
		lineHeight: 20,
		marginBottom: 14,
		paddingRight: 8
	},
	blueprintSteps: {
		gap: 10
	},
	blueprintStepRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		borderRadius: 18,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 12,
		paddingVertical: 10
	},
	blueprintStepIndexWrap: {
		width: 28,
		height: 28,
		borderRadius: 14,
		backgroundColor: colors.primarySoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	blueprintStepIndex: {
		color: colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	blueprintStepText: {
		flex: 1,
		color: colors.ink,
		fontSize: 13,
		fontWeight: '700'
	},
	timelineContainer: { marginLeft: 6 },
	timelineRow: { flexDirection: 'row', alignItems: 'stretch' },
	timelineLeftPath: { width: 32, alignItems: 'center', paddingTop: 20 },
	timelineDot: {
		width: 14,
		height: 14,
		borderRadius: 7,
		backgroundColor: colors.border,
		borderWidth: 3,
		borderColor: colors.canvas,
		zIndex: 2
	},
	timelineDotActive: { backgroundColor: colors.primary },
	timelineLine: {
		width: 2,
		flex: 1,
		backgroundColor: colors.border,
		marginTop: -6,
		marginBottom: -6,
		zIndex: 1
	},
	timelineTaskDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.surfaceSoft },
	timelineTaskLine: { width: 2, flex: 1, backgroundColor: colors.surfaceSoft, marginVertical: -2 },
	routineCard: {
		flex: 1,
		position: 'relative',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 18,
		marginBottom: 16,
		overflow: 'hidden',
		...shadows.soft
	},
	routineCardActive: { borderColor: colors.border },
	routineAccent: {
		position: 'absolute',
		left: 0,
		top: 16,
		bottom: 16,
		width: 4,
		borderRadius: 999,
		backgroundColor: colors.surfaceSoft,
		zIndex: 2
	},
	routineAccentActive: {
		backgroundColor: colors.primary
	},
	routineTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
	routineIconWrap: {
		width: 38,
		height: 38,
		borderRadius: 14,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: colors.surfaceRaised,
		marginRight: 10,
		borderWidth: 1,
		borderColor: colors.border
	},
	routineTextWrap: { flex: 1 },
	routineTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', marginBottom: 4 },
	routineTime: { color: colors.primary, fontSize: 13, fontWeight: '700' },
	routineBadge: {
		borderRadius: 999,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 10,
		paddingVertical: 6,
		marginRight: 10
	},
	routineBadgeActive: {
		backgroundColor: colors.primarySoft,
		borderColor: 'transparent'
	},
	routineBadgeText: {
		color: colors.inkSoft,
		fontSize: 11,
		fontWeight: '800'
	},
	routineBadgeTextActive: {
		color: colors.ink
	},
	routineBody: {
		color: colors.inkSoft,
		fontSize: 13,
		lineHeight: 20,
		marginTop: 12,
		paddingRight: 8
	},
	taskInputSection: {
		borderRadius: 24,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 20,
		marginBottom: 16,
		overflow: 'hidden',
		...shadows.soft
	},
	inputEyebrow: {
		color: colors.primary,
		fontSize: 11,
		fontWeight: '800',
		letterSpacing: 1.2,
		marginBottom: 6
	},
	inputSubtitle: {
		color: colors.ink,
		fontSize: 13,
		fontWeight: '700',
		marginBottom: 12
	},
	textInput: {
		height: 56,
		backgroundColor: colors.surface,
		borderRadius: 14,
		paddingHorizontal: 16,
		fontSize: 16,
		color: colors.ink,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: colors.border
	},
	inputActionRow: { flexDirection: 'row', gap: 10 },
	notesInput: { height: 'auto', minHeight: 70, paddingVertical: 12, textAlignVertical: 'top', fontSize: 14 },
	plannerStatus: { color: colors.inkSoft, fontSize: 13, lineHeight: 19, marginTop: 12 },
	resetShortcut: { marginBottom: 16 },
	addBtn: {
		flex: 0.34,
		backgroundColor: colors.surfaceRaised,
		borderRadius: 14,
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 14,
		borderWidth: 1,
		borderColor: colors.border
	},
	addBtnText: { color: colors.ink, fontSize: 13, fontWeight: '800' },
	aiBtn: {
		flex: 0.66,
		borderRadius: 14,
		alignItems: 'center',
		justifyContent: 'center',
		flexDirection: 'row',
		gap: 6,
		paddingVertical: 14,
		overflow: 'hidden'
	},
	aiBtnText: { color: colors.onAction, fontSize: 15, fontWeight: '800' },
	modeJumpButton: {
		borderRadius: 12,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.surface,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		paddingVertical: 10,
		marginBottom: 16
	},
	modeJumpText: {
		color: colors.ink,
		fontSize: 12,
		fontWeight: '700'
	},
	aiPreviewCard: {
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.surface,
		padding: 16,
		marginBottom: 22
	},
	aiPreviewHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 8
	},
	aiPreviewHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	aiPreviewTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
	aiSourceText: {
		color: colors.primary,
		fontSize: 12,
		fontWeight: '800'
	},
	aiPreviewBody: {
		color: colors.inkSoft,
		fontSize: 13,
		lineHeight: 19,
		marginBottom: 10
	},
	aiStepsList: { gap: 8, marginBottom: 12 },
	savedCardsButton: {
		flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginBottom: 12,
		backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border, borderRadius: 12
	},
	savedCardsCopy: { flex: 1 },
	savedCardsTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
	savedCardsDetail: { color: colors.inkSoft, fontSize: 12, marginTop: 3 },
	aiStepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
	aiStepIndexWrap: {
		width: 22,
		height: 22,
		borderRadius: 11,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	aiStepIndex: { color: colors.ink, fontSize: 12, fontWeight: '800' },
	aiStepText: { flex: 1, color: colors.inkSoft, fontSize: 13, lineHeight: 19 },
	addPlanButton: {
		borderRadius: 12,
		backgroundColor: colors.primarySoft,
		borderWidth: 1,
		borderColor: colors.border,
		paddingVertical: 12,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6
	},
	addPlanButtonText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
	taskItemCard: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 16,
		marginBottom: 12,
		overflow: 'hidden'
	},
	taskComplete: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
	taskStart: { minWidth: 44, minHeight: 44, borderRadius: 22, backgroundColor: colors.action, alignItems: 'center', justifyContent: 'center' },
	taskTextCol: { flex: 1 },
	taskItemTitle: { color: colors.ink, fontSize: 15, fontWeight: '600', marginBottom: 2 },
	taskItemMeta: { color: colors.inkSoft, fontSize: 13, fontWeight: '700' },
	emptyTasksText: { color: colors.inkSoft, fontSize: 14, fontStyle: 'italic', paddingLeft: 32 }
} satisfies Record<string, TextStyle | ViewStyle>)
