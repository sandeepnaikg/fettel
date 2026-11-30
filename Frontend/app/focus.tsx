import React, { useEffect, useMemo, useRef } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { View, Text, Pressable, ScrollView, Animated } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import Svg, { Circle } from 'react-native-svg'

import { brand, shadows } from '@/constants/brand'
import { getAppBrandVisual } from '@/constants/app-brand'
import { useAppContext } from '../context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'

const MODES = {
	pomodoro: { label: 'Pomodoro', shortLabel: 'Pomodoro', fallbackMinutes: 25 },
	short: { label: 'Short Break', shortLabel: 'Short Break', fallbackMinutes: 5 },
	long: { label: 'Long Break', shortLabel: 'Long Break', fallbackMinutes: 15 }
} as const

type ModeKey = keyof typeof MODES

const RING_SIZE = 272
const RING_STROKE = 10
const R = (RING_SIZE - RING_STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * R

function formatDuration(totalMinutes: number) {
	if (totalMinutes <= 0) return '0m'
	const hours = Math.floor(totalMinutes / 60)
	const minutes = totalMinutes % 60
	if (hours === 0) return `${minutes}m`
	if (minutes === 0) return `${hours}h`
	return `${hours}h ${minutes}m`
}

export default function FocusScreen() {
	const {
		activeTaskId,
		tasks,
		completeTask,
		timer,
		startTimer,
		resumeTimer,
		pauseTimer,
		resetTimer: resetGlobalTimer,
		recordSession,
		blockedApps,
		nuclearMode
	} = useAppContext()

	const modeRef = React.useRef<ModeKey>('pomodoro')
	const [mode, setModeState] = React.useState<ModeKey>('pomodoro')
	const celebrationAnim = useRef(new Animated.Value(0)).current
	const didCelebrate = useRef(false)

	const setMode = (m: ModeKey) => {
		modeRef.current = m
		setModeState(m)
	}

	const activeTask = useMemo(
		() => tasks.find((t) => t.id === activeTaskId) || tasks.find((t) => !t.isCompleted) || null,
		[activeTaskId, tasks]
	)

	const modeDurationMs = useMemo(() => {
		if (mode === 'pomodoro') {
			return (activeTask?.durationMinutes || MODES.pomodoro.fallbackMinutes) * 60 * 1000
		}
		return MODES[mode].fallbackMinutes * 60 * 1000
	}, [activeTask, mode])

	// When mode changes, reset the global timer
	useEffect(() => {
		resetGlobalTimer(modeDurationMs)
		didCelebrate.current = false
		celebrationAnim.setValue(0)
	}, [mode, modeDurationMs, resetGlobalTimer, celebrationAnim])

	// Detect completion
	useEffect(() => {
		if (timer.totalMs > 0 && timer.elapsed >= timer.totalMs && !didCelebrate.current) {
			didCelebrate.current = true
			Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

			// Record session
			if (mode === 'pomodoro' && activeTask) {
				recordSession(activeTask.durationMinutes)
				completeTask(activeTask.id)
			}

			// Celebration pulse animation
			Animated.sequence([
				Animated.timing(celebrationAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
				Animated.timing(celebrationAnim, { toValue: 0.85, duration: 200, useNativeDriver: true }),
				Animated.timing(celebrationAnim, { toValue: 1, duration: 200, useNativeDriver: true })
			]).start()
		}
	}, [timer.elapsed, timer.totalMs, mode, activeTask, completeTask, recordSession, celebrationAnim])

	const timeLeftMs = Math.max(timer.totalMs - timer.elapsed, 0)
	const progress = timer.totalMs > 0 ? Math.min(timer.elapsed / timer.totalMs, 1) : 0
	const isDone = progress >= 1
	const focusCardStateStyle = isDone ? styles.taskCardDone : timer.isRunning ? styles.taskCardRunning : null

	const formatTime = (ms: number) => {
		const totalSec = Math.ceil(ms / 1000)
		const m = Math.floor(totalSec / 60)
		const s = totalSec % 60
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
	}

	// Simpler toggle using the timer state directly
	const toggleTimer = () => {
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
		if (timer.isRunning) {
			pauseTimer()
		} else {
			if (timer.totalMs === 0 || timer.elapsed === 0 || timer.elapsed >= timer.totalMs) {
				startTimer(modeDurationMs)
			} else {
				resumeTimer()
			}
		}
	}

	const handleReset = () => {
		resetGlobalTimer(modeDurationMs)
		didCelebrate.current = false
		celebrationAnim.setValue(0)
	}

	const handleSkip = () => {
		if (mode === 'pomodoro' && activeTask) {
			recordSession(Math.floor(timer.elapsed / 60000))
			completeTask(activeTask.id)
		}
		resetGlobalTimer(modeDurationMs)
		router.replace('/dashboard')
	}

	// SVG arc stroke offset: 0 = empty, CIRCUMFERENCE = full
	const strokeDashoffset = CIRCUMFERENCE * (1 - progress)

	const celebScale = celebrationAnim.interpolate({
		inputRange: [0, 1],
		outputRange: [1, 1.08]
	})

	const appUsageRows = useMemo(() => {
		return blockedApps
			.filter((app) => app.locked)
			.map((app) => {
				const usageRatio =
					app.dailyLimitMinutes > 0 ? Math.min(app.todayUsageMinutes / app.dailyLimitMinutes, 1) : 0
				return {
					...app,
					usageRatio
				}
			})
			.sort((a, b) => b.todayUsageMinutes - a.todayUsageMinutes)
	}, [blockedApps])

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<Pressable onPress={() => router.back()} style={styles.headerButton}>
					<Ionicons name="arrow-back" size={22} color={brand.colors.ink} />
				</Pressable>
				<Text style={styles.headerTitle}>Focus Mode</Text>
				<Pressable onPress={() => router.push('/settings')} style={styles.headerButton}>
					<Ionicons name="settings-outline" size={22} color={brand.colors.ink} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				<View style={styles.modeToggleWrap}>
					{(Object.keys(MODES) as ModeKey[]).map((item) => (
						<Pressable
							key={item}
							style={[styles.modeChip, mode === item && styles.modeChipActive]}
							onPress={() => setMode(item)}
						>
							<Text style={[styles.modeChipText, mode === item && styles.modeChipTextActive]}>
								{MODES[item].shortLabel}
							</Text>
						</Pressable>
					))}
				</View>

				{/* SVG Ring */}
				<Animated.View style={[styles.ringWrap, { transform: [{ scale: celebScale }] }]}>
					<Svg width={RING_SIZE + RING_STROKE} height={RING_SIZE + RING_STROKE}>
						{/* Track */}
						<Circle
							cx={(RING_SIZE + RING_STROKE) / 2}
							cy={(RING_SIZE + RING_STROKE) / 2}
							r={R}
							stroke={brand.colors.surfaceSoft}
							strokeWidth={RING_STROKE}
							fill="none"
						/>
						{/* Progress arc */}
						<Circle
							cx={(RING_SIZE + RING_STROKE) / 2}
							cy={(RING_SIZE + RING_STROKE) / 2}
							r={R}
							stroke={isDone ? '#48D89A' : brand.colors.primary}
							strokeWidth={RING_STROKE}
							fill="none"
							strokeDasharray={CIRCUMFERENCE}
							strokeDashoffset={strokeDashoffset}
							strokeLinecap="round"
							rotation="-90"
							origin={`${(RING_SIZE + RING_STROKE) / 2}, ${(RING_SIZE + RING_STROKE) / 2}`}
						/>
					</Svg>

					<View style={styles.countdownWrap}>
						{isDone ? (
							<>
								<Text style={styles.doneEmoji}>✅</Text>
								<Text style={styles.doneLabel}>Focus mode complete!</Text>
							</>
						) : (
							<>
								<Text style={styles.countdownText}>{formatTime(timeLeftMs)}</Text>
								<Text style={styles.countdownLabel}>Remaining</Text>
							</>
						)}
					</View>
				</Animated.View>

				<View style={styles.controlsRow}>
					<Pressable style={styles.secondaryControl} onPress={handleReset}>
						<Ionicons name="refresh" size={22} color={brand.colors.ink} />
					</Pressable>
					<Pressable style={styles.primaryControl} onPress={toggleTimer}>
						<Ionicons
							name={timer.isRunning ? 'pause' : isDone ? 'refresh' : 'play'}
							size={34}
							color={brand.colors.ink}
						/>
					</Pressable>
					<Pressable style={styles.secondaryControl} onPress={handleSkip}>
						<Ionicons name="play-skip-forward" size={22} color={brand.colors.ink} />
					</Pressable>
				</View>

				<View style={styles.taskCardWrap}>
					<Text style={styles.taskEyebrow}>Focus Mode</Text>
					<View style={[styles.taskCard, focusCardStateStyle]}>
						<View style={styles.taskIconWrap}>
							<Ionicons name="document-text-outline" size={22} color={brand.colors.primary} />
						</View>
						<View style={styles.taskTextWrap}>
							<Text style={styles.taskTitle}>{activeTask?.title || 'Focus mode ready'}</Text>
							<Text style={styles.taskSubtitle}>
								{mode === 'pomodoro'
									? `${Math.max(tasks.filter((t) => !t.isCompleted).length, 1)} task(s) in queue`
									: MODES[mode].label}
							</Text>
						</View>
						<Pressable onPress={() => router.push('/modal')}>
							<Ionicons name="create-outline" size={20} color={brand.colors.inkSoft} />
						</Pressable>
					</View>
				</View>

				<View style={styles.appUsageCardWrap}>
					<Text style={styles.taskEyebrow}>App Usage</Text>
					<View style={styles.appUsageCard}>
						{appUsageRows.map((app, index) => {
							const appVisual = getAppBrandVisual(app.name)
							const fillWidth = (
								app.usageRatio <= 0 ? '4%' : `${Math.round(app.usageRatio * 100)}%`
							) as `${number}%`
							return (
								<View
									key={app.id}
									style={[styles.appUsageRow, index === appUsageRows.length - 1 && styles.appUsageRowLast]}
								>
									<View style={[styles.appUsageIconWrap, { backgroundColor: appVisual.iconBackground }]}>
										<Ionicons
											name={app.icon as React.ComponentProps<typeof Ionicons>['name']}
											size={17}
											color={appVisual.iconColor}
										/>
									</View>
									<View style={styles.appUsageMain}>
										<View style={styles.appUsageTop}>
											<Text style={styles.appUsageName}>{app.name}</Text>
											<Text style={styles.appUsageValue}>{formatDuration(app.todayUsageMinutes)}</Text>
										</View>
										<View style={[styles.appUsageTrack, { backgroundColor: appVisual.progressTrack }]}>
											<View
												style={[
													styles.appUsageFill,
													{ width: fillWidth, backgroundColor: appVisual.progressColor }
												]}
											/>
										</View>
									</View>
								</View>
							)
						})}
						{appUsageRows.length === 0 ? (
							<Text style={styles.appUsageEmpty}>Turn on app toggles in Apps tab to track usage here.</Text>
						) : null}
						<Text style={styles.appUsageFootnote}>
							{nuclearMode
								? 'Locked apps stay blocked while this focus session runs.'
								: 'Blocking is off. You can enable it in the Apps tab.'}
						</Text>
					</View>
				</View>
			</ScrollView>
		</SafeAreaView>
	)
}

const styles = createCompactStyles({
	container: { flex: 1, backgroundColor: brand.colors.canvas },
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 24,
		paddingTop: 8,
		paddingBottom: 12,
		backgroundColor: 'rgba(238,250,245,0.88)',
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border
	},
	headerButton: {
		width: 40,
		height: 40,
		borderRadius: 20,
		alignItems: 'center',
		justifyContent: 'center'
	},
	headerTitle: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '800'
	},
	scrollContent: {
		flexGrow: 1,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 24,
		paddingTop: 24,
		paddingBottom: 36,
		gap: 28
	},
	emptyScrollContent: { flexGrow: 1, justifyContent: 'center' },
	modeToggleWrap: {
		flexDirection: 'row',
		backgroundColor: brand.colors.surfaceSoft,
		padding: 4,
		borderRadius: 999,
		width: '100%',
		maxWidth: 330
	},
	modeChip: {
		flex: 1,
		borderRadius: 999,
		paddingVertical: 12,
		alignItems: 'center',
		justifyContent: 'center'
	},
	modeChipActive: { backgroundColor: brand.colors.surface, ...shadows.soft },
	modeChipText: { color: brand.colors.inkSoft, fontSize: 13, fontWeight: '700' },
	modeChipTextActive: { color: brand.colors.ink },
	ringWrap: {
		width: RING_SIZE + RING_STROKE,
		height: RING_SIZE + RING_STROKE,
		alignItems: 'center',
		justifyContent: 'center'
	},
	countdownWrap: {
		position: 'absolute',
		alignItems: 'center',
		justifyContent: 'center'
	},
	countdownText: {
		color: brand.colors.ink,
		fontSize: 64,
		fontWeight: '900',
		letterSpacing: -2,
		fontVariant: ['tabular-nums']
	},
	countdownLabel: {
		marginTop: 8,
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 2
	},
	doneEmoji: { fontSize: 48, marginBottom: 6 },
	doneLabel: {
		color: brand.colors.primary,
		fontSize: 16,
		fontWeight: '800',
		textAlign: 'center'
	},
	controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 24 },
	secondaryControl: {
		width: 56,
		height: 56,
		borderRadius: 28,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	primaryControl: {
		width: 88,
		height: 88,
		borderRadius: 44,
		backgroundColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.card
	},
	taskCardWrap: { width: '100%', alignItems: 'center' },
	taskEyebrow: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1.4,
		marginBottom: 12
	},
	taskCard: {
		width: '100%',
		backgroundColor: brand.colors.surface,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 14,
		...shadows.soft
	},
	taskCardRunning: {
		backgroundColor: 'rgba(45,190,142,0.14)',
		borderColor: 'rgba(45,190,142,0.42)'
	},
	taskCardDone: {
		backgroundColor: 'rgba(72,216,154,0.16)',
		borderColor: 'rgba(72,216,154,0.48)'
	},
	taskIconWrap: {
		width: 48,
		height: 48,
		borderRadius: 14,
		backgroundColor: brand.colors.surface,
		alignItems: 'center',
		justifyContent: 'center'
	},
	taskTextWrap: { flex: 1 },
	taskTitle: { color: brand.colors.ink, fontSize: 16, fontWeight: '800', marginBottom: 4 },
	taskSubtitle: { color: brand.colors.inkSoft, fontSize: 13 },
	appUsageCardWrap: { width: '100%', alignItems: 'center' },
	appUsageCard: {
		width: '100%',
		backgroundColor: brand.colors.surface,
		borderRadius: 22,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		gap: 10,
		...shadows.soft
	},
	appUsageRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		marginBottom: 4
	},
	appUsageRowLast: {
		marginBottom: 0
	},
	appUsageIconWrap: {
		width: 34,
		height: 34,
		borderRadius: 10,
		alignItems: 'center',
		justifyContent: 'center'
	},
	appUsageMain: {
		flex: 1
	},
	appUsageTop: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 4,
		gap: 8
	},
	appUsageName: {
		color: brand.colors.ink,
		fontSize: 13,
		fontWeight: '700'
	},
	appUsageValue: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '700'
	},
	appUsageTrack: {
		width: '100%',
		height: 8,
		borderRadius: 999,
		overflow: 'hidden'
	},
	appUsageFill: {
		height: '100%',
		borderRadius: 999
	},
	appUsageEmpty: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		textAlign: 'center',
		marginBottom: 4
	},
	appUsageFootnote: {
		marginTop: 8,
		color: brand.colors.inkSoft,
		fontSize: 12,
		textAlign: 'center'
	},
	emptyWrap: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 32
	},
	emptyTitle: { color: brand.colors.ink, fontSize: 28, fontWeight: '800', marginBottom: 8 },
	emptySubtitle: {
		color: brand.colors.inkSoft,
		textAlign: 'center',
		fontSize: 15,
		lineHeight: 22,
		marginBottom: 24
	},
	emptyButton: {
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 22,
		paddingVertical: 16,
		borderRadius: 16
	},
	emptyButtonText: { color: brand.colors.ink, fontWeight: '800', fontSize: 15 }
})
