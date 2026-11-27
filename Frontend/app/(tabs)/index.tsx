import React, { useCallback, useMemo, useRef, useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { View, Text, StyleSheet, Pressable, ScrollView, Animated, Alert, Platform, type LayoutChangeEvent } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'

import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '../../context/AppContext'
import { useMarketContext } from '../../context/MarketContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { WidgetPreview } from '@/components/widget-preview'
import { QuickAddFab } from '@/components/quick-add-fab'
import { EmptyState } from '@/components/empty-state'
import { useFabScroll } from '@/hooks/use-fab-scroll'

const TOP_QUOTE = 'Do not watch the clock, do what it does and keep going.'

function formatMinutes(totalMinutes: number) {
	const hours = Math.floor(totalMinutes / 60)
	const minutes = totalMinutes % 60
	if (hours === 0) return `${minutes}m`
	if (minutes === 0) return `${hours}h`
	return `${hours}h ${minutes}m`
}

function getTodayKey() {
	return new Date().toISOString().slice(0, 10)
}

function AnimatedButton({ children, onPress, style, disabled }: any) {
	const scaleAnim = useRef(new Animated.Value(1)).current

	const handlePressIn = () => {
		Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start()
	}

	const handlePressOut = () => {
		Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()
	}

	return (
		<Animated.View style={[{ transform: [{ scale: scaleAnim }] }, disabled && { opacity: 0.6 }]}>
			<Pressable
				onPressIn={handlePressIn}
				onPressOut={handlePressOut}
				onPress={onPress}
				style={style}
				disabled={disabled}
			>
				{children}
			</Pressable>
		</Animated.View>
	)
}

export default function CommandDashboardScreen() {
	const {
		tasks,
		blockedApps,
		setActiveTaskId,
		setNuclearMode,
		sessionHistory,
		daysConsecutive,
		toggleTaskCompletion,
		deleteTask
	} = useAppContext()
	const { dueFlashcards, studyNotes } = useMarketContext()

	const completedTasks = useMemo(() => tasks.filter((task) => task.isCompleted), [tasks])
	const pendingTasks = useMemo(() => tasks.filter((task) => !task.isCompleted), [tasks])
	const nextTask = pendingTasks[0] ?? tasks[0] ?? null

	const plannedMinutes = tasks.reduce((sum, task) => sum + task.durationMinutes, 0)
	const focusedMinutes = completedTasks.reduce((sum, task) => sum + task.durationMinutes, 0)
	const lockedApps = blockedApps.filter((app) => app.locked)
	const todayEntry = sessionHistory.find((session) => session.date === getTodayKey())
	const sessionsToday = todayEntry?.sessions ?? 0
	const usageTrackedMinutes = lockedApps.reduce((sum, app) => sum + app.todayUsageMinutes, 0)
	const weeklyWastedMinutes = blockedApps.reduce(
		(sum, app) => sum + app.usageHistory.reduce((daySum, minutes) => daySum + minutes, 0),
		0
	)
	const weeklyWastedDays = weeklyWastedMinutes / 1440
	const completionRate =
		plannedMinutes > 0 ? Math.min(Math.round((focusedMinutes / plannedMinutes) * 100), 100) : 0

	const handleStartFocus = () => {
		if (!nextTask) {
			router.push('/modal')
			return
		}
		setActiveTaskId(nextTask.id)
		setNuclearMode(true)
		router.push('/pomodoro')
	}

	const [todoFilter, setTodoFilter] = useState<'pending' | 'all' | 'completed'>('pending')
	const [dashboardPanel, setDashboardPanel] = useState<'overview' | 'tasks'>('overview')

	const filteredTodoTasks = useMemo(() => {
		const sorted = [...tasks].sort((a, b) => {
			if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1
			return a.createdAt - b.createdAt
		})
		if (todoFilter === 'all') return sorted
		if (todoFilter === 'completed') return sorted.filter((task) => task.isCompleted)
		return sorted.filter((task) => !task.isCompleted)
	}, [tasks, todoFilter])

	const handleDeleteTask = (taskId: string, title: string) => {
		Alert.alert('Delete task?', `"${title}" will be removed from your to-do list.`, [
			{ text: 'Cancel', style: 'cancel' },
			{ text: 'Delete', style: 'destructive', onPress: () => deleteTask(taskId) }
		])
	}

	const metricGradientColors =
		completionRate >= 100
			? (['rgba(45,190,142,0.2)', 'rgba(45,190,142,0.05)'] as const)
			: (['rgba(255,255,255,0.7)', 'rgba(255,255,255,0.3)'] as const)
	const scrollRef = useRef<ScrollView | null>(null)
	const todoCardYRef = useRef(0)
	const shouldScrollToTodoRef = useRef(false)
	const { isFabVisible, onScroll } = useFabScroll(30)

	const scrollToTodoSection = useCallback((yOverride?: number) => {
		const targetY = Math.max((yOverride ?? todoCardYRef.current) - 18, 0)
		requestAnimationFrame(() => {
			scrollRef.current?.scrollTo({ y: targetY, animated: true })
		})
	}, [])

	const handleTodoBoardPress = () => {
		shouldScrollToTodoRef.current = true
		setDashboardPanel('tasks')
		if (todoCardYRef.current > 0) {
			scrollToTodoSection()
			shouldScrollToTodoRef.current = false
		}
	}

	const handleTodoCardLayout = (event: LayoutChangeEvent) => {
		const nextY = event.nativeEvent.layout.y
		todoCardYRef.current = nextY
		if (shouldScrollToTodoRef.current) {
			scrollToTodoSection(nextY)
			shouldScrollToTodoRef.current = false
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<ScrollView
				ref={scrollRef}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
				onScroll={onScroll}
				scrollEventThrottle={16}
			>
				<View style={styles.header}>
					<Text style={styles.headerTitle}>Focus Mode</Text>
					<View style={styles.headerRightWrap}>
						<View style={styles.streakBadge}>
							<Text style={styles.streakText}>{daysConsecutive}</Text>
							<Text style={styles.streakEmoji}>🔥</Text>
						</View>
						<AnimatedButton onPress={() => router.push('/settings')} style={styles.headerIconWrap}>
							<Ionicons name="settings-outline" size={22} color={brand.colors.ink} />
						</AnimatedButton>
					</View>
				</View>

				<View style={styles.quoteCard}>
					<LinearGradient
						colors={['rgba(255,255,255,0.78)', 'rgba(255,255,255,0.18)']}
						style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]}
					/>
					<View style={styles.quoteRow}>
						<View style={styles.quoteIconWrap}>
							<Ionicons name="sparkles-outline" size={16} color={brand.colors.primary} />
						</View>
						<Text style={styles.topQuote}>{TOP_QUOTE}</Text>
					</View>
				</View>

				<View style={styles.lossCard}>
					<LinearGradient
						colors={['rgba(255,255,255,0.88)', 'rgba(255,255,255,0.32)']}
						style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]}
					/>
					<View style={styles.lossHeaderRow}>
						<View style={styles.lossHeaderCopy}>
							<Text style={styles.lossEyebrow}>DISTRACTION COST</Text>
							<Text style={styles.lossTitle}>
								In the last 7 days, distractions took {formatMinutes(weeklyWastedMinutes)}.
							</Text>
							<Text style={styles.lossSubtitle}>
								That is about {weeklyWastedDays.toFixed(1)} day
								{weeklyWastedDays >= 1.95 || weeklyWastedDays < 0.95 ? 's' : ''} of your time.
							</Text>
						</View>
					</View>
					<View style={styles.lossStatsRow}>
						<View style={styles.lossStatCard}>
							<Text style={styles.lossStatLabel}>Today</Text>
							<Text style={styles.lossStatValue}>{formatMinutes(usageTrackedMinutes)}</Text>
							<Text style={styles.lossStatFoot}>tracked app usage</Text>
						</View>
						<View style={styles.lossStatCard}>
							<Text style={styles.lossStatLabel}>This week</Text>
							<Text style={styles.lossStatValue}>{formatMinutes(weeklyWastedMinutes)}</Text>
							<Text style={styles.lossStatFoot}>time burned</Text>
						</View>
					</View>
				</View>

				<View style={styles.heroCard}>
					<View style={styles.heroGlow} />
					<Text style={styles.heroTitle}>Ready to focus?</Text>
					<Text style={styles.heroSubtitle}>
						Run your next deep-work session with blocking and timer flow fully aligned.
					</Text>
					<AnimatedButton
						style={[styles.heroButton, !nextTask && styles.heroButtonNoTask]}
						onPress={handleStartFocus}
					>
						<Ionicons name="flash" size={18} color={brand.colors.ink} />
						<Text style={styles.heroButtonText}>{nextTask ? 'Start Focus Session' : 'Add a task first'}</Text>
					</AnimatedButton>
				</View>

				<AnimatedButton
					style={styles.flashcardEntryCard}
					onPress={() => router.push('/flashcards')}
				>
					<LinearGradient
						colors={['rgba(255,255,255,0.76)', 'rgba(255,255,255,0.24)']}
						style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]}
					/>
					<View style={styles.flashcardEntryLeft}>
						<View style={styles.flashcardIconWrap}>
							<Ionicons name="layers-outline" size={22} color={brand.colors.primary} />
						</View>
						<View style={styles.flashcardCopy}>
							<Text style={styles.flashcardEntryTitle}>Study Cards</Text>
							<Text style={styles.flashcardEntrySub}>
								{studyNotes.length} saved notes • {dueFlashcards.length} cards due for quick revision
							</Text>
						</View>
					</View>
					<Ionicons name="chevron-forward" size={20} color={brand.colors.inkSoft} />
				</AnimatedButton>

				<AnimatedButton style={styles.todoShortcutCard} onPress={handleTodoBoardPress}>
					<LinearGradient
						colors={['rgba(255,255,255,0.76)', 'rgba(255,255,255,0.22)']}
						style={[StyleSheet.absoluteFillObject, { borderRadius: 20 }]}
					/>
					<View style={styles.todoShortcutLeft}>
						<View style={styles.todoShortcutIconWrap}>
							<Ionicons name="list-outline" size={20} color={brand.colors.primary} />
						</View>
						<View style={styles.todoShortcutCopy}>
							<Text style={styles.todoShortcutTitle}>To-Do Board</Text>
							<Text style={styles.todoShortcutSub}>
								{pendingTasks.length} pending • {completedTasks.length} completed
							</Text>
						</View>
					</View>
					<Ionicons name="chevron-forward" size={20} color={brand.colors.inkSoft} />
				</AnimatedButton>

				{/* Study Hub Fast Access Carousel */}
				<View style={styles.hubHeaderRow}>
					<Text style={styles.hubHeaderTitle}>Sage Study Hub</Text>
					<Pressable onPress={() => router.push('/settings')}>
						<Text style={styles.hubHeaderLink}>View All →</Text>
					</Pressable>
				</View>
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={styles.hubScrollRow}
				>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/planner')}>
						<Ionicons name="calendar-outline" size={16} color={brand.colors.primary} />
						<Text style={styles.hubPillText}>Timeline</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/notes-library')}>
						<Ionicons name="book-outline" size={16} color="#6EC3D9" />
						<Text style={styles.hubPillText}>Notes</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/calendar')}>
						<Ionicons name="today-outline" size={16} color="#F4A261" />
						<Text style={styles.hubPillText}>Calendar</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/community')}>
						<Ionicons name="people-outline" size={16} color="#2DBE8E" />
						<Text style={styles.hubPillText}>Rooms</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/accountability')}>
						<Ionicons name="heart-outline" size={16} color="#FF8FAE" />
						<Text style={styles.hubPillText}>Partners</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/exam-tracker')}>
						<Ionicons name="school-outline" size={16} color="#9ED7E5" />
						<Text style={styles.hubPillText}>Exam Tracker</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/flashcard-decks')}>
						<Ionicons name="layers-outline" size={16} color="#2DBE8E" />
						<Text style={styles.hubPillText}>Decks</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/achievements')}>
						<Ionicons name="trophy-outline" size={16} color="#F4A261" />
						<Text style={styles.hubPillText}>Badges</Text>
					</Pressable>
					<Pressable style={styles.hubPillCard} onPress={() => router.push('/wellbeing')}>
						<Ionicons name="leaf-outline" size={16} color="#6EC3D9" />
						<Text style={styles.hubPillText}>Breathing</Text>
					</Pressable>
				</ScrollView>

				{/* Home Screen Widget Preview */}
				<WidgetPreview />

				<View style={styles.sectionHeader}>
					<Text style={styles.sectionTitle}>Key performance matrix</Text>
					<Text style={styles.sectionSubtitle}>One glance at the indicators that matter for today.</Text>
				</View>

				<View style={styles.panelSwitchRow}>
					<Pressable
						style={[styles.panelChip, dashboardPanel === 'overview' && styles.panelChipActive]}
						onPress={() => setDashboardPanel('overview')}
					>
						<Text style={[styles.panelChipText, dashboardPanel === 'overview' && styles.panelChipTextActive]}>
							Overview
						</Text>
					</Pressable>
					<Pressable
						style={[styles.panelChip, dashboardPanel === 'tasks' && styles.panelChipActive]}
						onPress={() => setDashboardPanel('tasks')}
					>
						<Text style={[styles.panelChipText, dashboardPanel === 'tasks' && styles.panelChipTextActive]}>
							Tasks
						</Text>
					</Pressable>
				</View>

				<View style={styles.matrixWrap}>
					{dashboardPanel === 'overview' ? (
						<>
							<View style={styles.metricCard}>
								<LinearGradient
									colors={['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.3)']}
									style={[StyleSheet.absoluteFillObject, { borderRadius: 18 }]}
								/>
								<View style={styles.metricTop}>
									<Ionicons name="timer-outline" size={16} color={brand.colors.primary} />
									<Text style={styles.metricLabel}>Focus time</Text>
								</View>
								<Text style={styles.metricValue}>{formatMinutes(focusedMinutes)}</Text>
								<Text style={styles.metricFoot}>{sessionsToday} sessions today</Text>
							</View>

							<View style={styles.metricCard}>
								<LinearGradient
									colors={['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.3)']}
									style={[StyleSheet.absoluteFillObject, { borderRadius: 18 }]}
								/>
								<View style={styles.metricTop}>
									<Ionicons name="checkbox-outline" size={16} color={brand.colors.primary} />
									<Text style={styles.metricLabel}>Tasks done</Text>
								</View>
								<Text style={styles.metricValue}>{completedTasks.length}</Text>
								<Text style={styles.metricFoot}>{pendingTasks.length} left</Text>
							</View>
						</>
					) : (
						<>
							<View style={styles.metricCard}>
								<LinearGradient
									colors={['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.3)']}
									style={[StyleSheet.absoluteFillObject, { borderRadius: 18 }]}
								/>
								<View style={styles.metricTop}>
									<Ionicons name="shield-checkmark-outline" size={16} color={brand.colors.primary} />
									<Text style={styles.metricLabel}>Apps blocked</Text>
								</View>
								<Text style={styles.metricValue}>{lockedApps.length}</Text>
								<Text style={styles.metricFoot}>{formatMinutes(usageTrackedMinutes)} tracked</Text>
							</View>

							<View style={[styles.metricCard, completionRate >= 100 && styles.metricCardHighlight]}>
								<LinearGradient
									colors={metricGradientColors}
									style={[StyleSheet.absoluteFillObject, { borderRadius: 18 }]}
								/>
								<View style={styles.metricTop}>
									<Ionicons name="analytics-outline" size={16} color={brand.colors.primary} />
									<Text style={styles.metricLabel}>Completion</Text>
								</View>
								<Text style={styles.metricValue}>{completionRate}%</Text>
								<Text style={styles.metricFoot}>{formatMinutes(plannedMinutes)} planned</Text>
							</View>
						</>
					)}
				</View>

				{dashboardPanel === 'tasks' && (
					<View style={styles.todoCard} onLayout={handleTodoCardLayout}>
						<LinearGradient
							colors={['rgba(255,255,255,0.7)', 'rgba(255,255,255,0.2)']}
							style={[StyleSheet.absoluteFillObject, { borderRadius: 24 }]}
						/>
						<View style={styles.todoHeaderRow}>
							<View>
								<Text style={styles.todoTitle}>To-Do List</Text>
								<Text style={styles.todoSubtitle}>Plan, execute, and close tasks with one tap.</Text>
							</View>
							<AnimatedButton
								onPress={() => router.push('/modal')}
								style={styles.todoAddButton}
							>
								<Ionicons name="add" size={18} color={brand.colors.ink} />
							</AnimatedButton>
						</View>

						<View style={styles.todoFilterRow}>
							{(['pending', 'all', 'completed'] as const).map((filter) => {
								const isActive = todoFilter === filter
								const label = filter === 'pending' ? 'Pending' : filter === 'completed' ? 'Done' : 'All'
								return (
									<Pressable
										key={filter}
										onPress={() => setTodoFilter(filter)}
										style={[styles.todoFilterChip, isActive && styles.todoFilterChipActive]}
									>
										<Text style={[styles.todoFilterText, isActive && styles.todoFilterTextActive]}>{label}</Text>
									</Pressable>
								)
							})}
						</View>

						<View style={styles.todoListWrap}>
							{filteredTodoTasks.length === 0 ? (
								<EmptyState
									icon="checkbox-outline"
									title="No tasks in this view"
									description="Plan your next focus block or generate an AI breakdown."
									actionLabel="+ Add Task"
									onAction={() => router.push('/modal')}
								/>
							) : (
								filteredTodoTasks.map((task) => (
									<View key={task.id} style={styles.todoItemRow}>
										<Pressable
											onPress={() => toggleTaskCompletion(task.id)}
											style={styles.todoCheckButton}
										>
											<Ionicons
												name={task.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
												size={22}
												color={task.isCompleted ? brand.colors.primary : brand.colors.inkSoft}
											/>
										</Pressable>
										<Pressable
											onPress={() => toggleTaskCompletion(task.id)}
											style={styles.todoMain}
										>
											<Text
												style={[styles.todoItemTitle, task.isCompleted && styles.todoItemTitleDone]}
												numberOfLines={2}
											>
												{task.title}
											</Text>
											<Text style={styles.todoItemMeta}>
												{task.priority} • {task.durationMinutes}m
												{task.breakdownSteps?.length ? ` • ${task.breakdownSteps.length} AI steps` : ''}
											</Text>
										</Pressable>
										<View style={styles.todoActions}>
											<Pressable
												onPress={() => router.push({ pathname: '/modal', params: { editId: task.id } })}
											>
												<Ionicons name="create-outline" size={18} color={brand.colors.inkSoft} />
											</Pressable>
											<Pressable onPress={() => handleDeleteTask(task.id, task.title)}>
												<Ionicons name="trash-outline" size={18} color="#b55555" />
											</Pressable>
										</View>
									</View>
								))
							)}
						</View>
					</View>
				)}
			</ScrollView>
			<QuickAddFab
				bottomOffset={Platform.OS === 'android' ? 84 : 94}
				visible={dashboardPanel !== 'tasks' && isFabVisible}
			/>
		</SafeAreaView>
	)
}

const styles = createCompactStyles({
	container: {
		flex: 1,
		backgroundColor: brand.colors.canvas
	},
	hubEntryCard: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		padding: 18,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'white',
		marginBottom: 20,
		...shadows.soft,
		overflow: 'hidden'
	},
	hubEntryLeft: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 14
	},
	hubIconWrap: {
		width: 44,
		height: 44,
		borderRadius: 14,
		backgroundColor: 'rgba(255,255,255,0.8)',
		alignItems: 'center',
		justifyContent: 'center'
	},
	hubEntryTitle: {
		color: brand.colors.ink,
		fontSize: 16,
		fontWeight: '800',
		marginBottom: 2
	},
	hubEntrySub: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		fontWeight: '600'
	},
	lossCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 24,
		borderWidth: 1,
		borderColor: 'white',
		padding: 18,
		marginBottom: 18,
		...shadows.soft
	},
	lossHeaderRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 12,
		marginBottom: 14
	},
	lossHeaderCopy: {
		flex: 1
	},
	lossEyebrow: {
		color: '#5f6c67',
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1.2,
		marginBottom: 8
	},
	lossTitle: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '900',
		lineHeight: 25,
		marginBottom: 8
	},
	lossSubtitle: {
		color: brand.colors.inkSoft,
		fontSize: 14,
		lineHeight: 21
	},
	lossStatsRow: {
		flexDirection: 'row',
		gap: 10
	},
	lossStatCard: {
		flex: 1,
		borderRadius: 18,
		backgroundColor: 'rgba(255,255,255,0.78)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14
	},
	lossStatLabel: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 6
	},
	lossStatValue: {
		color: brand.colors.ink,
		fontSize: 20,
		fontWeight: '900',
		marginBottom: 4
	},
	lossStatFoot: {
		color: brand.colors.primary,
		fontSize: 12,
		fontWeight: '700'
	},
	marketLoopCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 22,
		borderWidth: 1,
		borderColor: 'white',
		padding: 18,
		marginBottom: 22,
		...shadows.soft
	},
	marketLoopEyebrow: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1.1,
		marginBottom: 8
	},
	marketLoopTitle: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '900',
		lineHeight: 24,
		marginBottom: 12
	},
	marketLoopChips: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 8,
		marginBottom: 14
	},
	marketLoopChip: {
		borderRadius: 999,
		backgroundColor: 'rgba(255,255,255,0.82)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 10,
		paddingVertical: 6
	},
	marketLoopChipText: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	marketLoopActions: {
		flexDirection: 'row',
		gap: 8
	},
	marketLoopPrimary: {
		flex: 0.58,
		borderRadius: 12,
		backgroundColor: brand.colors.primarySoft,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 11,
		alignItems: 'center',
		justifyContent: 'center',
		flexDirection: 'row',
		gap: 6
	},
	marketLoopSecondary: {
		flex: 0.42,
		borderRadius: 12,
		backgroundColor: 'rgba(255,255,255,0.9)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 11,
		alignItems: 'center',
		justifyContent: 'center',
		flexDirection: 'row',
		gap: 6
	},
	marketLoopPrimaryText: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	marketLoopSecondaryText: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	flashcardEntryCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'white',
		padding: 16,
		marginBottom: 20,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		...shadows.soft
	},
	flashcardEntryLeft: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		flex: 1
	},
	flashcardIconWrap: {
		width: 44,
		height: 44,
		borderRadius: 14,
		backgroundColor: 'rgba(255,255,255,0.86)',
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	flashcardCopy: {
		flex: 1,
		paddingRight: 8
	},
	flashcardEntryTitle: {
		color: brand.colors.ink,
		fontSize: 16,
		fontWeight: '800',
		marginBottom: 2
	},
	flashcardEntrySub: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		lineHeight: 18
	},
	todoShortcutCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'white',
		padding: 16,
		marginBottom: 20,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		...shadows.soft
	},
	todoShortcutLeft: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		flex: 1
	},
	todoShortcutIconWrap: {
		width: 44,
		height: 44,
		borderRadius: 14,
		backgroundColor: 'rgba(255,255,255,0.86)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		alignItems: 'center',
		justifyContent: 'center'
	},
	todoShortcutCopy: {
		flex: 1,
		paddingRight: 8
	},
	todoShortcutTitle: {
		color: brand.colors.ink,
		fontSize: 16,
		fontWeight: '800',
		marginBottom: 2
	},
	todoShortcutSub: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		lineHeight: 18
	},
	scrollContent: {
		paddingTop: 8,
		paddingHorizontal: 20,
		paddingBottom: 112
	},
	header: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		paddingVertical: 8,
		marginBottom: 6
	},
	headerTitle: {
		color: brand.colors.ink,
		fontSize: 22,
		fontWeight: '900',
		letterSpacing: -0.5
	},
	headerRightWrap: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		paddingTop: 2
	},
	quoteCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'white',
		marginBottom: 16,
		...shadows.soft
	},
	quoteRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		paddingHorizontal: 16,
		paddingVertical: 14
	},
	quoteIconWrap: {
		width: 34,
		height: 34,
		borderRadius: 17,
		backgroundColor: 'rgba(255,255,255,0.86)',
		borderWidth: 1,
		borderColor: brand.colors.border,
		alignItems: 'center',
		justifyContent: 'center'
	},
	topQuote: {
		flex: 1,
		color: brand.colors.ink,
		fontSize: 14,
		lineHeight: 21,
		fontWeight: '700'
	},
	panelSwitchRow: {
		flexDirection: 'row',
		gap: 8,
		marginBottom: 12
	},
	panelChip: {
		flex: 1,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: brand.colors.border,
		backgroundColor: 'rgba(255,255,255,0.5)',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 8
	},
	panelChipActive: {
		backgroundColor: 'white',
		borderColor: 'white'
	},
	panelChipText: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '700'
	},
	panelChipTextActive: {
		color: brand.colors.ink,
		fontWeight: '800'
	},
	streakBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: 'rgba(255,255,255,0.6)',
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999,
		borderWidth: 1,
		borderColor: 'white',
		...shadows.soft
	},
	streakText: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink,
		marginRight: 4
	},
	streakEmoji: {
		fontSize: 14
	},
	headerIconWrap: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: 'rgba(255,255,255,0.5)',
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderColor: 'white'
	},
	heroCard: {
		position: 'relative',
		overflow: 'hidden',
		borderRadius: 28,
		padding: 22,
		backgroundColor: 'rgba(45,190,142,0.16)',
		borderWidth: 1,
		borderColor: 'rgba(45,190,142,0.3)',
		marginBottom: 20
	},
	heroGlow: {
		position: 'absolute',
		right: -20,
		top: -30,
		width: 120,
		height: 120,
		borderRadius: 60,
		backgroundColor: 'rgba(111,211,176,0.3)'
	},
	heroTitle: {
		color: brand.colors.ink,
		fontSize: 22,
		fontWeight: '800',
		letterSpacing: -0.3,
		marginBottom: 6
	},
	heroSubtitle: {
		color: brand.colors.inkSoft,
		fontSize: 14,
		lineHeight: 21,
		marginBottom: 18
	},
	heroButton: {
		height: 56,
		borderRadius: 16,
		backgroundColor: brand.colors.primary,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		...shadows.soft
	},
	heroButtonNoTask: {
		opacity: 0.75
	},
	heroButtonText: {
		color: brand.colors.ink,
		fontSize: 16,
		fontWeight: '800'
	},
	sectionHeader: {
		marginBottom: 14
	},
	sectionTitle: {
		color: brand.colors.ink,
		fontSize: 22,
		fontWeight: '800',
		letterSpacing: -0.2,
		marginBottom: 4
	},
	sectionSubtitle: {
		color: brand.colors.inkSoft,
		fontSize: 14
	},
	matrixWrap: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
		marginBottom: 20
	},
	metricCard: {
		position: 'relative',
		width: '48%',
		borderRadius: 18,
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.7)',
		borderTopColor: 'rgba(255,255,255,0.9)',
		padding: 14,
		overflow: 'hidden',
		...shadows.soft,
		elevation: 4
	},
	metricCardHighlight: {
		borderColor: 'rgba(45,190,142,0.4)'
	},
	metricTop: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		marginBottom: 12
	},
	metricLabel: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1
	},
	metricValue: {
		color: brand.colors.ink,
		fontSize: 22,
		fontWeight: '900',
		letterSpacing: -0.3,
		marginBottom: 4
	},
	metricFoot: {
		color: brand.colors.primary,
		fontSize: 12,
		fontWeight: '700'
	},
	sectionEyebrow: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1.2,
		marginBottom: 12,
		textAlign: 'center'
	},
	todoCard: {
		position: 'relative',
		borderRadius: 24,
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.6)',
		borderTopColor: 'rgba(255,255,255,0.9)',
		padding: 16,
		marginBottom: 12,
		overflow: 'hidden',
		...shadows.soft
	},
	todoHeaderRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		marginBottom: 10,
		gap: 10
	},
	todoTitle: {
		color: brand.colors.ink,
		fontSize: 20,
		fontWeight: '800',
		marginBottom: 2
	},
	todoSubtitle: {
		color: brand.colors.inkSoft,
		fontSize: 13
	},
	todoAddButton: {
		width: 34,
		height: 34,
		borderRadius: 17,
		backgroundColor: 'rgba(255,255,255,0.8)',
		alignItems: 'center',
		justifyContent: 'center'
	},
	todoFilterRow: {
		flexDirection: 'row',
		gap: 8,
		marginBottom: 10
	},
	todoFilterChip: {
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999,
		backgroundColor: 'rgba(255,255,255,0.6)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.85)'
	},
	todoFilterChipActive: {
		backgroundColor: brand.colors.primary,
		borderColor: brand.colors.primary
	},
	todoFilterText: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '700'
	},
	todoFilterTextActive: {
		color: brand.colors.ink
	},
	todoListWrap: {
		gap: 8
	},
	todoItemRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		borderRadius: 14,
		backgroundColor: 'rgba(255,255,255,0.66)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.9)',
		paddingHorizontal: 10,
		paddingVertical: 10
	},
	todoCheckButton: {
		paddingRight: 2
	},
	todoMain: {
		flex: 1
	},
	todoItemTitle: {
		color: brand.colors.ink,
		fontSize: 14,
		fontWeight: '700',
		marginBottom: 2
	},
	todoItemTitleDone: {
		textDecorationLine: 'line-through',
		color: brand.colors.inkSoft
	},
	todoItemMeta: {
		color: brand.colors.inkSoft,
		fontSize: 12
	},
	todoActions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingLeft: 6
	},
	todoEmptyText: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		textAlign: 'center',
		paddingVertical: 10
	},
	hubHeaderRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginTop: 18,
		marginBottom: 8,
		paddingHorizontal: 2
	},
	hubHeaderTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	hubHeaderLink: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.primary
	},
	hubScrollRow: {
		gap: 8,
		paddingBottom: 4
	},
	hubPillCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 9,
		borderRadius: 14,
		...shadows.soft
	},
	hubPillText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.ink
	}
})
