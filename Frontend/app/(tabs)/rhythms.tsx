import React, { useMemo, useState } from 'react'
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
	Platform
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'

import { brand, shadows } from '@/constants/brand'
import { DEFAULT_TRACK_ID, LEARNING_TRACKS, type LearningTrackId } from '@/constants/learning'
import { generateAIBreakdown, type BreakdownSource } from '@/lib/ai-breakdown'
import { useAppContext } from '../../context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'
import { SectionAccordion } from '@/components/section-accordion'
import { QuickAddFab } from '@/components/quick-add-fab'
import { useFabScroll } from '@/hooks/use-fab-scroll'

type RoutineItem = {
	id: string
	title: string
	time: string
	active: boolean
	icon: React.ComponentProps<typeof Ionicons>['name']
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
	const { isFabVisible, onScroll } = useFabScroll(30)

	const [routines, setRoutines] = useState(INITIAL_ROUTINES)
	const [taskInput, setTaskInput] = useState('')
	const [rhythmView, setRhythmView] = useState<'overview' | 'planner' | 'tasks'>('overview')
	const [selectedTrackId, setSelectedTrackId] = useState<LearningTrackId>(DEFAULT_TRACK_ID)
	const [isBreakingDown, setIsBreakingDown] = useState(false)
	const [aiSteps, setAiSteps] = useState<string[]>([])
	const [aiSource, setAiSource] = useState<BreakdownSource | 'manual'>('manual')
	const [aiNote, setAiNote] = useState('')

	const selectedTrack = useMemo(
		() => LEARNING_TRACKS.find((track) => track.id === selectedTrackId) ?? LEARNING_TRACKS[0],
		[selectedTrackId]
	)

	const pendingTasks = useMemo(() => tasks.filter((task) => !task.isCompleted), [tasks])
	const activeRoutineCount = useMemo(() => routines.filter((routine) => routine.active).length, [routines])
	const nextTaskPreview = pendingTasks[0]?.title ?? 'No task queued yet'

	const toggleRoutine = (id: string) => {
		setRoutines((prev) =>
			prev.map((routine) => (routine.id === id ? { ...routine, active: !routine.active } : routine))
		)
	}

	const handleBreakDown = async () => {
		const cleaned = taskInput.trim()
		if (!cleaned) {
			Alert.alert('Add a topic first', 'Type a chapter or topic before using AI breakdown.')
			return
		}

		setIsBreakingDown(true)
		try {
			const result = await generateAIBreakdown({
				task: cleaned,
				trackId: selectedTrackId,
				objective: selectedTrack.goal,
				durationMinutes: 30,
				maxSteps: 5
			})

			setAiSteps(result.steps)
			setAiSource(result.source)
			setAiNote(result.note)
		} finally {
			setIsBreakingDown(false)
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
		setAiSteps([])
		setAiSource('manual')
		setAiNote('')
	}

	const handleAddBreakdownTasks = () => {
		const cleaned = taskInput.trim()
		if (!cleaned || aiSteps.length === 0) {
			Alert.alert('Generate first', 'Create an AI breakdown before adding plan tasks.')
			return
		}

		addTask(cleaned, 'High Priority', 45, {
			source: 'ai',
			breakdownSteps: aiSteps,
			notes: `${aiNote} Track: ${selectedTrack.label}`
		})

		aiSteps.forEach((step, index) => {
			addTask(`${index + 1}. ${step}`, 'Medium Priority', 20, {
				source: 'ai',
				notes: `Sub-task from: ${cleaned}`
			})
		})

		setTaskInput('')
		setAiSteps([])
		setAiSource('manual')
		setAiNote('')
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<ScrollView
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
				onScroll={onScroll}
				scrollEventThrottle={16}
			>
				<View style={styles.header}>
					<View style={styles.headerRow}>
						<View style={styles.headerCopy}>
							<Text style={styles.headerTitle}>Rhythm & Flow</Text>
							<Text style={styles.headerSubtitle}>
								Build your day rhythm, then let AI break each topic into doable steps.
							</Text>
						</View>
						<HeaderNavButton icon="close" fallbackHref="/(tabs)" />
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

				{rhythmView === 'overview' && (
					<>
						<View style={styles.flowHeroCard}>
							<View style={styles.flowHeroGlowPrimary} />
							<View style={styles.flowHeroGlowSecondary} />
							<LinearGradient
								colors={['rgba(255,255,255,0.86)', 'rgba(255,255,255,0.26)']}
								style={[StyleSheet.absoluteFillObject, { borderRadius: 28 }]}
							/>
							<Text style={styles.flowHeroEyebrow}>RHYTHM SYSTEM</Text>
							<Text style={styles.flowHeroTitle}>
								Design a day that protects your focus before distractions get a vote.
							</Text>
							<Text style={styles.flowHeroBody}>
								Your current track is {selectedTrack.label}. Keep the structure simple, repeatable, and hard to
								break.
							</Text>
							<View style={styles.flowSignalRow}>
								<View style={styles.flowSignalChip}>
									<Ionicons name="layers-outline" size={14} color={brand.colors.primary} />
									<Text style={styles.flowSignalChipText}>{selectedTrack.label}</Text>
								</View>
								<View style={styles.flowSignalChip}>
									<Ionicons name="play-forward-outline" size={14} color={brand.colors.primary} />
									<Text style={styles.flowSignalChipText}>{selectedTrack.rhythmTemplate[0]}</Text>
								</View>
							</View>
							<View style={styles.flowStatsRow}>
								<View style={styles.flowStatCard}>
									<Text style={styles.flowStatLabel}>Active blocks</Text>
									<Text style={styles.flowStatValue}>{activeRoutineCount}</Text>
									<Text style={styles.flowStatFoot}>running now</Text>
								</View>
								<View style={styles.flowStatCard}>
									<Text style={styles.flowStatLabel}>Pending tasks</Text>
									<Text style={styles.flowStatValue}>{pendingTasks.length}</Text>
									<Text style={styles.flowStatFoot}>waiting for execution</Text>
								</View>
								<View style={styles.flowStatCard}>
									<Text style={styles.flowStatLabel}>Blueprint steps</Text>
									<Text style={styles.flowStatValue}>{selectedTrack.rhythmTemplate.length}</Text>
									<Text style={styles.flowStatFoot}>for this track</Text>
								</View>
							</View>
							<View style={styles.flowHeroActions}>
								<Pressable style={styles.flowHeroPrimaryAction} onPress={() => setRhythmView('planner')}>
									<Ionicons name="sparkles-outline" size={14} color={brand.colors.ink} />
									<Text style={styles.flowHeroPrimaryActionText}>Open AI planner</Text>
								</Pressable>
								<Pressable style={styles.flowHeroSecondaryAction} onPress={() => setRhythmView('tasks')}>
									<Ionicons name="list-outline" size={14} color={brand.colors.ink} />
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
												setAiSteps([])
												setAiSource('manual')
												setAiNote('')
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
									<Ionicons name="sparkles-outline" size={14} color={brand.colors.ink} />
									<Text style={styles.trackContextButtonText}>Use this track in AI planner</Text>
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
									colors={['rgba(255,255,255,0.78)', 'rgba(255,255,255,0.26)']}
									style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]}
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
														? ['rgba(255,255,255,0.88)', 'rgba(203,243,227,0.6)']
														: ['rgba(255,255,255,0.76)', 'rgba(255,255,255,0.3)']
												}
												style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]}
											/>
											<View style={styles.routineTopRow}>
												<View style={styles.routineIconWrap}>
													<Ionicons name={routine.icon} size={16} color={brand.colors.primary} />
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
													trackColor={{ false: brand.colors.surfaceSoft, true: brand.colors.primary }}
													thumbColor={brand.colors.surface}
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
							<Ionicons name="sparkles-outline" size={14} color={brand.colors.ink} />
							<Text style={styles.modeJumpText}>Open AI planner</Text>
						</Pressable>
					</>
				)}

				{rhythmView === 'planner' && (
					<>
						<View style={styles.taskInputSection}>
							<LinearGradient
								colors={['rgba(255,255,255,0.82)', 'rgba(255,255,255,0.45)']}
								style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]}
							/>
							<Text style={styles.inputEyebrow}>REAL AI TASK BREAKDOWN</Text>
							<Text style={styles.inputSubtitle}>Current track: {selectedTrack.label}</Text>
							<TextInput
								style={styles.textInput}
								placeholder={`e.g., Revise ${selectedTrack.label} chapter 3...`}
								placeholderTextColor={brand.colors.inkSoft}
								value={taskInput}
								onChangeText={(value) => {
									setTaskInput(value)
									setAiSteps([])
									setAiSource('manual')
									setAiNote('')
								}}
							/>
							<View style={styles.inputActionRow}>
								<Pressable style={styles.addBtn} onPress={handleRegularAdd}>
									<Text style={styles.addBtnText}>Add Task</Text>
								</Pressable>
								<Pressable style={styles.aiBtn} onPress={handleBreakDown} disabled={isBreakingDown}>
									<LinearGradient
										colors={[brand.colors.primary, '#1CA37B']}
										style={[StyleSheet.absoluteFillObject, { borderRadius: 14 }]}
									/>
									{isBreakingDown ? (
										<ActivityIndicator size="small" color="white" />
									) : (
										<>
											<Ionicons name="sparkles" size={14} color="white" />
											<Text style={styles.aiBtnText}>Break It Down</Text>
										</>
									)}
								</Pressable>
							</View>
						</View>

						{aiSteps.length > 0 && (
							<View style={styles.aiPreviewCard}>
								<View style={styles.aiPreviewHeader}>
									<View style={styles.aiPreviewHeaderLeft}>
										<Ionicons name="flash-outline" size={18} color={brand.colors.primary} />
										<Text style={styles.aiPreviewTitle}>AI plan ready</Text>
									</View>
									<Text style={styles.aiSourceText}>{aiSource === 'ai' ? 'Live AI' : 'Fallback'}</Text>
								</View>
								<Text style={styles.aiPreviewBody}>{aiNote}</Text>

								<View style={styles.aiStepsList}>
									{aiSteps.map((step, index) => (
										<View key={`${step}-${index}`} style={styles.aiStepRow}>
											<View style={styles.aiStepIndexWrap}>
												<Text style={styles.aiStepIndex}>{index + 1}</Text>
											</View>
											<Text style={styles.aiStepText}>{step}</Text>
										</View>
									))}
								</View>

								<Pressable style={styles.addPlanButton} onPress={handleAddBreakdownTasks}>
									<Ionicons name="add-circle-outline" size={16} color={brand.colors.ink} />
									<Text style={styles.addPlanButtonText}>Add plan to To-Do</Text>
								</Pressable>
							</View>
						)}
						<Pressable style={styles.modeJumpButton} onPress={() => setRhythmView('tasks')}>
							<Ionicons name="checkbox-outline" size={14} color={brand.colors.ink} />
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

								<Pressable
									style={styles.taskItemCard}
									onPress={() => toggleTaskCompletion(task.id)}
								>
									<LinearGradient
										colors={['rgba(255,255,255,0.6)', 'rgba(255,255,255,0.2)']}
										style={[StyleSheet.absoluteFillObject, { borderRadius: 16 }]}
									/>
									<Ionicons name="ellipse-outline" size={20} color={brand.colors.inkSoft} />
									<View style={styles.taskTextCol}>
										<Text style={styles.taskItemTitle}>{task.title}</Text>
										<Text style={styles.taskItemMeta}>
											{task.durationMinutes}m
											{task.breakdownSteps?.length ? ` • ${task.breakdownSteps.length} AI steps` : ''}
										</Text>
									</View>
								</Pressable>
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
			<QuickAddFab
				bottomOffset={Platform.OS === 'android' ? 84 : 94}
				visible={isFabVisible}
			/>
		</SafeAreaView>
	)
}

const styles = createCompactStyles({
	container: { flex: 1, backgroundColor: brand.colors.canvas },
	scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 112 },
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
	headerTitle: { color: brand.colors.ink, fontSize: 22, fontWeight: '900', marginBottom: 4, letterSpacing: -0.4 },
	headerSubtitle: { color: brand.colors.inkSoft, fontSize: 15, lineHeight: 22, maxWidth: '92%' },
	viewSwitchRow: {
		flexDirection: 'row',
		gap: 8,
		marginBottom: 14,
		padding: 5,
		borderRadius: 18,
		backgroundColor: 'rgba(255,255,255,0.5)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.8)'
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
		backgroundColor: 'white',
		borderColor: 'rgba(255,255,255,0.96)',
		...shadows.soft
	},
	viewChipText: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '700'
	},
	viewChipTextActive: {
		color: brand.colors.ink,
		fontWeight: '800'
	},
	flowHeroCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 28,
		borderWidth: 1,
		borderColor: 'white',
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
		backgroundColor: 'rgba(111,211,176,0.22)'
	},
	flowHeroGlowSecondary: {
		position: 'absolute',
		bottom: -58,
		left: -24,
		width: 132,
		height: 132,
		borderRadius: 66,
		backgroundColor: 'rgba(158,215,229,0.18)'
	},
	flowHeroEyebrow: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1.2,
		marginBottom: 8
	},
	flowHeroTitle: {
		color: brand.colors.ink,
		fontSize: 21,
		fontWeight: '900',
		lineHeight: 27,
		marginBottom: 8
	},
	flowHeroBody: {
		color: brand.colors.inkSoft,
		fontSize: 14,
		lineHeight: 21,
		marginBottom: 14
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
		backgroundColor: 'rgba(255,255,255,0.84)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 10,
		paddingVertical: 7
	},
	flowSignalChipText: {
		color: brand.colors.ink,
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
		backgroundColor: 'rgba(255,255,255,0.82)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 10,
		paddingVertical: 10
	},
	flowStatLabel: {
		color: brand.colors.inkSoft,
		fontSize: 10,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 4
	},
	flowStatValue: {
		color: brand.colors.ink,
		fontSize: 20,
		fontWeight: '900',
		marginBottom: 2
	},
	flowStatFoot: {
		color: brand.colors.primary,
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
		backgroundColor: brand.colors.primarySoft,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 12,
		alignItems: 'center',
		justifyContent: 'center',
		flexDirection: 'row',
		gap: 6
	},
	flowHeroSecondaryAction: {
		flex: 0.42,
		borderRadius: 14,
		backgroundColor: 'rgba(255,255,255,0.88)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 12,
		alignItems: 'center',
		justifyContent: 'center',
		flexDirection: 'row',
		gap: 6
	},
	flowHeroPrimaryActionText: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	flowHeroSecondaryActionText: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	sectionEyebrow: {
		color: brand.colors.inkSoft,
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
		borderColor: brand.colors.border,
		backgroundColor: 'rgba(255,255,255,0.75)',
		paddingHorizontal: 14,
		paddingVertical: 8
	},
	trackChipActive: {
		backgroundColor: brand.colors.primary,
		borderColor: 'transparent'
	},
	trackChipText: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		fontWeight: '700'
	},
	trackChipTextActive: {
		color: brand.colors.ink
	},
	trackContextCard: {
		marginTop: 12,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'white',
		backgroundColor: 'rgba(255,255,255,0.66)',
		padding: 16,
		...shadows.soft
	},
	trackContextTitle: { color: brand.colors.ink, fontSize: 15, fontWeight: '800', marginBottom: 6 },
	trackContextBody: { color: brand.colors.inkSoft, fontSize: 13, lineHeight: 20, marginBottom: 12 },
	trackQuickStats: {
		gap: 8,
		marginBottom: 12
	},
	trackQuickStat: {
		borderRadius: 16,
		backgroundColor: 'rgba(255,255,255,0.76)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 10
	},
	trackQuickStatLabel: {
		color: brand.colors.inkSoft,
		fontSize: 10,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 4
	},
	trackQuickStatValue: {
		color: brand.colors.ink,
		fontSize: 13,
		fontWeight: '800'
	},
	trackContextButton: {
		alignSelf: 'flex-start',
		borderRadius: 999,
		backgroundColor: brand.colors.primarySoft,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 9,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6
	},
	trackContextButtonText: { color: brand.colors.ink, fontSize: 12, fontWeight: '800' },
	blueprintCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 24,
		borderWidth: 1,
		borderColor: 'white',
		padding: 18,
		...shadows.soft
	},
	blueprintTitle: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '900',
		lineHeight: 24,
		marginBottom: 6
	},
	blueprintBody: {
		color: brand.colors.inkSoft,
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
		backgroundColor: 'rgba(255,255,255,0.76)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 10
	},
	blueprintStepIndexWrap: {
		width: 28,
		height: 28,
		borderRadius: 14,
		backgroundColor: brand.colors.primarySoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	blueprintStepIndex: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	blueprintStepText: {
		flex: 1,
		color: brand.colors.ink,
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
		backgroundColor: brand.colors.border,
		borderWidth: 3,
		borderColor: brand.colors.canvas,
		zIndex: 2
	},
	timelineDotActive: { backgroundColor: brand.colors.primary },
	timelineLine: {
		width: 2,
		flex: 1,
		backgroundColor: brand.colors.border,
		marginTop: -6,
		marginBottom: -6,
		zIndex: 1
	},
	timelineTaskDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: brand.colors.surfaceSoft },
	timelineTaskLine: { width: 2, flex: 1, backgroundColor: 'rgba(34,44,66,0.05)', marginVertical: -2 },
	routineCard: {
		flex: 1,
		position: 'relative',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'white',
		padding: 18,
		marginBottom: 16,
		overflow: 'hidden',
		...shadows.soft
	},
	routineCardActive: { borderColor: 'rgba(45,190,142,0.4)' },
	routineAccent: {
		position: 'absolute',
		left: 0,
		top: 16,
		bottom: 16,
		width: 4,
		borderRadius: 999,
		backgroundColor: 'rgba(200,234,217,0.9)',
		zIndex: 2
	},
	routineAccentActive: {
		backgroundColor: brand.colors.primary
	},
	routineTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
	routineIconWrap: {
		width: 38,
		height: 38,
		borderRadius: 14,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'white',
		marginRight: 10,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	routineTextWrap: { flex: 1 },
	routineTitle: { color: brand.colors.ink, fontSize: 16, fontWeight: '800', marginBottom: 4 },
	routineTime: { color: brand.colors.primary, fontSize: 13, fontWeight: '700' },
	routineBadge: {
		borderRadius: 999,
		backgroundColor: 'rgba(255,255,255,0.76)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 10,
		paddingVertical: 6,
		marginRight: 10
	},
	routineBadgeActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: 'transparent'
	},
	routineBadgeText: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '800'
	},
	routineBadgeTextActive: {
		color: brand.colors.ink
	},
	routineBody: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		lineHeight: 20,
		marginTop: 12,
		paddingRight: 8
	},
	taskInputSection: {
		borderRadius: 24,
		borderWidth: 1,
		borderColor: 'white',
		padding: 20,
		marginBottom: 16,
		overflow: 'hidden',
		...shadows.soft
	},
	inputEyebrow: {
		color: brand.colors.primary,
		fontSize: 11,
		fontWeight: '800',
		letterSpacing: 1.2,
		marginBottom: 6
	},
	inputSubtitle: {
		color: brand.colors.ink,
		fontSize: 13,
		fontWeight: '700',
		marginBottom: 12
	},
	textInput: {
		height: 56,
		backgroundColor: 'rgba(255,255,255,0.7)',
		borderRadius: 14,
		paddingHorizontal: 16,
		fontSize: 16,
		color: brand.colors.ink,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: 'white'
	},
	inputActionRow: { flexDirection: 'row', gap: 10 },
	addBtn: {
		flex: 0.34,
		backgroundColor: 'white',
		borderRadius: 14,
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 14,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	addBtnText: { color: brand.colors.ink, fontSize: 13, fontWeight: '800' },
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
	aiBtnText: { color: 'white', fontSize: 15, fontWeight: '800' },
	modeJumpButton: {
		borderRadius: 12,
		borderWidth: 1,
		borderColor: brand.colors.border,
		backgroundColor: 'rgba(255,255,255,0.72)',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		paddingVertical: 10,
		marginBottom: 16
	},
	modeJumpText: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '700'
	},
	aiPreviewCard: {
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		backgroundColor: 'rgba(255,255,255,0.7)',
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
	aiPreviewTitle: { color: brand.colors.ink, fontSize: 17, fontWeight: '800' },
	aiSourceText: {
		color: brand.colors.primary,
		fontSize: 12,
		fontWeight: '800'
	},
	aiPreviewBody: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		lineHeight: 19,
		marginBottom: 10
	},
	aiStepsList: { gap: 8, marginBottom: 12 },
	aiStepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
	aiStepIndexWrap: {
		width: 22,
		height: 22,
		borderRadius: 11,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	aiStepIndex: { color: brand.colors.ink, fontSize: 12, fontWeight: '800' },
	aiStepText: { flex: 1, color: brand.colors.inkSoft, fontSize: 13, lineHeight: 19 },
	addPlanButton: {
		borderRadius: 12,
		backgroundColor: brand.colors.primarySoft,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 12,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6
	},
	addPlanButtonText: { color: brand.colors.ink, fontSize: 14, fontWeight: '800' },
	taskItemCard: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: 'white',
		padding: 16,
		marginBottom: 12,
		overflow: 'hidden'
	},
	taskTextCol: { flex: 1 },
	taskItemTitle: { color: brand.colors.ink, fontSize: 15, fontWeight: '600', marginBottom: 2 },
	taskItemMeta: { color: brand.colors.inkSoft, fontSize: 13, fontWeight: '700' },
	emptyTasksText: { color: brand.colors.inkSoft, fontSize: 14, fontStyle: 'italic', paddingLeft: 32 }
})
