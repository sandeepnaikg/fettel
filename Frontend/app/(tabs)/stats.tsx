import React, { useMemo, useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { View, Text, StyleSheet, ScrollView, Pressable, Share, Alert, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'

import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'
import { SectionAccordion } from '@/components/section-accordion'
import { QuickAddFab } from '@/components/quick-add-fab'
import { useFabScroll } from '@/hooks/use-fab-scroll'
import { useAppContext } from '../../context/AppContext'
import { useMarketContext } from '../../context/MarketContext'

function formatMinutes(totalMinutes: number) {
	if (totalMinutes <= 0) return '0m'
	const hours = Math.floor(totalMinutes / 60)
	const minutes = totalMinutes % 60
	if (hours === 0) return `${minutes}m`
	if (minutes === 0) return `${hours}h`
	return `${hours}h ${minutes}m`
}

function clamp(value: number, min: number, max: number) {
	return Math.min(max, Math.max(min, value))
}

function dateKey(value: Date) {
	return value.toISOString().slice(0, 10)
}

export default function MirrorScreen() {
	const { tasks, blockedApps, sessionHistory, daysConsecutive, logMood } = useAppContext()
	const {
		generateWeeklyReport,
		applyRecoveryDay,
		streakFreezeCredits,
		recoveryDates,
		dueFlashcards,
		missionAlarms
	} = useMarketContext()
	const { isFabVisible, onScroll } = useFabScroll(30)
	const [statsView, setStatsView] = useState<'overview' | 'insights' | 'wellness'>('overview')

	const completedTasks = useMemo(() => tasks.filter((task) => task.isCompleted), [tasks])
	const pendingTasks = useMemo(() => tasks.filter((task) => !task.isCompleted), [tasks])

	const totalFocusedMinutes = useMemo(
		() => sessionHistory.reduce((sum, session) => sum + session.minutes, 0),
		[sessionHistory]
	)
	const totalSessions = useMemo(
		() => sessionHistory.reduce((sum, session) => sum + session.sessions, 0),
		[sessionHistory]
	)
	const averageSessionMinutes = totalSessions > 0 ? Math.round(totalFocusedMinutes / totalSessions) : 0

	const weeklyData = useMemo(() => {
		const minutesByDate = new Map(sessionHistory.map((entry) => [entry.date, entry.minutes]))
		const sessionsByDate = new Map(sessionHistory.map((entry) => [entry.date, entry.sessions]))
		const days = []
		for (let i = 6; i >= 0; i -= 1) {
			const day = new Date()
			day.setDate(day.getDate() - i)
			const key = dateKey(day)
			const weekday = day.toLocaleDateString('en-US', { weekday: 'short' })
			days.push({
				key,
				label: weekday,
				minutes: minutesByDate.get(key) ?? 0,
				sessions: sessionsByDate.get(key) ?? 0
			})
		}
		return days
	}, [sessionHistory])

	const weeklyFocusedMinutes = weeklyData.reduce((sum, day) => sum + day.minutes, 0)
	const activeFocusDays = weeklyData.filter((day) => day.sessions > 0).length
	const maxDailyMinutes = Math.max(...weeklyData.map((day) => day.minutes), 1)

	const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0

	const topDistractingApp = useMemo(() => {
		if (blockedApps.length === 0) return null
		return [...blockedApps].sort((a, b) => b.todayUsageMinutes - a.todayUsageMinutes)[0] ?? null
	}, [blockedApps])

	const lockedApps = blockedApps.filter((app) => app.locked).length
	const totalFocusDebtMinutes = blockedApps.reduce((sum, app) => sum + app.focusDebtMinutes, 0)
	const shieldCoverage = blockedApps.length > 0 ? Math.round((lockedApps / blockedApps.length) * 100) : 0
	const aiBreakdownTasks = tasks.filter((task) => task.breakdownSteps && task.breakdownSteps.length > 0).length

	const focusScore = useMemo(() => {
		const completionComponent = Math.round(completionRate * 0.45)
		const streakComponent = Math.min(daysConsecutive * 7, 25)
		const consistencyComponent = activeFocusDays * 4
		const base = 15
		const distractionPenalty = topDistractingApp
			? Math.min(Math.round(topDistractingApp.todayUsageMinutes / 10), 20)
			: 0
		return clamp(completionComponent + streakComponent + consistencyComponent + base - distractionPenalty, 0, 100)
	}, [completionRate, daysConsecutive, activeFocusDays, topDistractingApp])

	const topMood = useMemo(() => {
		const allMoods = sessionHistory.flatMap((s) => s.moodRatings || [])
		if (!allMoods.length) return '😐'
		const counts = allMoods.reduce(
			(acc, m) => {
				acc[m] = (acc[m] || 0) + 1
				return acc
			},
			{} as Record<string, number>
		)
		return Object.keys(counts).reduce((a, b) => (counts[a] > counts[b] ? a : b))
	}, [sessionHistory])

	const moodFocusCorrelation = useMemo(() => {
		const moodToScore: Record<string, number> = { '😵': 1, '😐': 2, '🙂': 3, '🤩': 4, '😄': 4 }
		const points: { mood: number; minutes: number }[] = []
		sessionHistory.forEach((day) => {
			const moods = day.moodRatings || []
			if (moods.length === 0) return
			const avgMood =
				moods.map((mood) => moodToScore[mood] ?? 2).reduce((sum, value) => sum + value, 0) / moods.length
			points.push({ mood: avgMood, minutes: day.minutes })
		})

		if (points.length < 2) return 0
		const meanMood = points.reduce((sum, point) => sum + point.mood, 0) / points.length
		const meanMinutes = points.reduce((sum, point) => sum + point.minutes, 0) / points.length

		let numerator = 0
		let moodVariance = 0
		let minuteVariance = 0
		points.forEach((point) => {
			const dx = point.mood - meanMood
			const dy = point.minutes - meanMinutes
			numerator += dx * dy
			moodVariance += dx * dx
			minuteVariance += dy * dy
		})

		if (moodVariance === 0 || minuteVariance === 0) return 0
		const correlation = numerator / Math.sqrt(moodVariance * minuteVariance)
		return Math.round(correlation * 100)
	}, [sessionHistory])

	const aiInsights = useMemo(() => {
		const insights: string[] = []

		if (completionRate < 50) {
			insights.push('Completion is below 50%. Keep only 3 priority tasks tomorrow and time-box each one.')
		} else if (completionRate >= 80) {
			insights.push('Strong execution trend. Protect this rhythm by scheduling your first focus block earlier.')
		}

		if (topDistractingApp && topDistractingApp.todayUsageMinutes > topDistractingApp.dailyLimitMinutes) {
			insights.push(
				`${topDistractingApp.name} exceeded limit today. Lower its limit by 15 minutes and keep it blocked during focus.`
			)
		}

		if (aiBreakdownTasks < pendingTasks.length && pendingTasks.length > 0) {
			insights.push(
				'Use AI breakdown on pending tasks to reduce start friction and increase completion consistency.'
			)
		}

		if (daysConsecutive >= 5) {
			insights.push(
				`You are on a ${daysConsecutive}-day streak. Add one recovery block to sustain long-term pace.`
			)
		} else {
			insights.push('Build momentum with one non-negotiable 25-minute session at the same time each day.')
		}

		if (activeFocusDays <= 3) {
			insights.push(
				'Focus sessions are concentrated on few days. Spread them across at least 5 days for steadier progress.'
			)
		}

		if (moodFocusCorrelation >= 25) {
			insights.push(
				`Mood-focus correlation is +${moodFocusCorrelation}. Protect routines that improve mood before deep work.`
			)
		} else if (moodFocusCorrelation <= -15) {
			insights.push(
				`Mood-focus correlation is ${moodFocusCorrelation}. Add a reset ritual before sessions to stabilize output.`
			)
		}

		return insights.slice(0, 4)
	}, [
		completionRate,
		topDistractingApp,
		aiBreakdownTasks,
		pendingTasks.length,
		daysConsecutive,
		activeFocusDays,
		moodFocusCorrelation
	])

	const handleShareReport = async () => {
		try {
			await Share.share({
				title: 'Weekly Progress Report',
				message: generateWeeklyReport()
			})
		} catch {
			Alert.alert('Share failed', 'Could not open report sharing right now.')
		}
	}

	const handleUseRecovery = () => {
		const applied = applyRecoveryDay()
		if (applied) {
			Alert.alert('Recovery applied', 'Streak protected for today.')
		} else {
			Alert.alert('Recovery unavailable', 'No freeze credits left or already used today.')
		}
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
							<Text style={styles.headerTitle}>AI Analytics</Text>
							<Text style={styles.headerSubtitle}>
								Signal over noise: your focus performance, distraction pressure, and next best moves.
							</Text>
						</View>
						<HeaderNavButton icon="close" fallbackHref="/(tabs)" />
					</View>
				</View>

				<View style={styles.viewSwitchRow}>
					<Pressable
						style={[styles.viewChip, statsView === 'overview' && styles.viewChipActive]}
						onPress={() => setStatsView('overview')}
					>
						<Text
							numberOfLines={1}
							style={[styles.viewChipText, statsView === 'overview' && styles.viewChipTextActive]}
						>
							Overview
						</Text>
					</Pressable>
					<Pressable
						style={[styles.viewChip, statsView === 'insights' && styles.viewChipActive]}
						onPress={() => setStatsView('insights')}
					>
						<Text
							numberOfLines={1}
							style={[styles.viewChipText, statsView === 'insights' && styles.viewChipTextActive]}
						>
							Insights
						</Text>
					</Pressable>
					<Pressable
						style={[styles.viewChip, statsView === 'wellness' && styles.viewChipActive]}
						onPress={() => setStatsView('wellness')}
					>
						<Text
							numberOfLines={1}
							style={[styles.viewChipText, statsView === 'wellness' && styles.viewChipTextActive]}
						>
							Wellness
						</Text>
					</Pressable>
				</View>

				{statsView === 'overview' && (
					<>
						<View style={styles.scoreCard}>
							<LinearGradient
								colors={['rgba(255,255,255,0.78)', 'rgba(255,255,255,0.36)']}
								style={StyleSheet.absoluteFillObject}
							/>
							<View style={styles.scoreTop}>
								<View>
									<Text style={styles.scoreLabel}>Focus Score</Text>
									<Text style={styles.scoreValue}>{focusScore}</Text>
								</View>
								<View style={styles.scoreBadge}>
									<Ionicons name="sparkles-outline" size={18} color={brand.colors.primary} />
									<Text style={styles.scoreBadgeText}>AI</Text>
								</View>
							</View>
							<Text style={styles.scoreSub}>
								{completionRate}% completion • {daysConsecutive} day streak • {activeFocusDays}/7 active focus days
							</Text>
						</View>

						<View style={styles.metricsRow}>
							<View style={styles.metricCard}>
								<Text style={styles.metricTitle}>This week</Text>
								<Text style={styles.metricValue}>{formatMinutes(weeklyFocusedMinutes)}</Text>
								<Text style={styles.metricFoot}>{totalSessions} sessions total</Text>
							</View>
							<View style={styles.metricCard}>
								<Text style={styles.metricTitle}>Avg session</Text>
								<Text style={styles.metricValue}>{formatMinutes(averageSessionMinutes)}</Text>
								<Text style={styles.metricFoot}>{completedTasks.length} tasks done</Text>
							</View>
						</View>

						<SectionAccordion
							title="7-Day Focus Trend"
							subtitle="Collapse the chart when you only need the high-level score and metrics."
							containerStyle={styles.accordionWrap}
							headerStyle={styles.accordionHeader}
							contentStyle={styles.accordionContent}
							titleStyle={styles.accordionTitle}
							subtitleStyle={styles.accordionSubtitle}
						>
							<View style={styles.card}>
								<View style={styles.weeklyChart}>
									{weeklyData.map((day) => {
										const height = Math.max(10, Math.round((day.minutes / maxDailyMinutes) * 90))
										return (
											<View key={day.key} style={styles.barWrap}>
												<View style={styles.barTrack}>
													<View style={[styles.barFill, { height }]} />
												</View>
												<Text style={styles.barLabel}>{day.label}</Text>
											</View>
										)
									})}
								</View>
							</View>
						</SectionAccordion>

						<SectionAccordion
							title="Distraction Radar"
							subtitle="Open this when you want the app pressure and shield coverage details."
							containerStyle={styles.accordionWrap}
							headerStyle={styles.accordionHeader}
							contentStyle={styles.accordionContent}
							titleStyle={styles.accordionTitle}
							subtitleStyle={styles.accordionSubtitle}
						>
							<View style={styles.card}>
								<View style={styles.radarRow}>
									<View>
										<Text style={styles.radarLabel}>Top app</Text>
										<Text style={styles.radarValue}>{topDistractingApp?.name ?? 'No tracked apps'}</Text>
										<Text style={styles.radarFoot}>
											{topDistractingApp
												? `${formatMinutes(topDistractingApp.todayUsageMinutes)} used today`
												: 'Enable app tracking in Apps tab'}
										</Text>
									</View>
									<View>
										<Text style={styles.radarLabel}>Shield coverage</Text>
										<Text style={styles.radarValue}>{shieldCoverage}%</Text>
										<Text style={styles.radarFoot}>
											{lockedApps}/{blockedApps.length} apps blocked
										</Text>
									</View>
								</View>
							</View>
						</SectionAccordion>

						<SectionAccordion
							title="Streak Recovery"
							subtitle="Keep the recovery layer available without letting it crowd the rest of the page."
							containerStyle={styles.accordionWrap}
							headerStyle={styles.accordionHeader}
							contentStyle={styles.accordionContent}
							titleStyle={styles.accordionTitle}
							subtitleStyle={styles.accordionSubtitle}
						>
							<View style={styles.card}>
								<View style={styles.recoveryGrid}>
									<View style={styles.recoveryStat}>
										<Text style={styles.recoveryStatLabel}>Freeze credits</Text>
										<Text style={styles.recoveryStatValue}>{streakFreezeCredits}</Text>
									</View>
									<View style={styles.recoveryStat}>
										<Text style={styles.recoveryStatLabel}>Recovery days</Text>
										<Text style={styles.recoveryStatValue}>{recoveryDates.length}</Text>
									</View>
									<View style={styles.recoveryStat}>
										<Text style={styles.recoveryStatLabel}>Cards due</Text>
										<Text style={styles.recoveryStatValue}>{dueFlashcards.length}</Text>
									</View>
									<View style={styles.recoveryStat}>
										<Text style={styles.recoveryStatLabel}>Focus debt</Text>
										<Text style={styles.recoveryStatValue}>{formatMinutes(totalFocusDebtMinutes)}</Text>
									</View>
								</View>
								<Text style={styles.radarFoot}>
									{missionAlarms.length > 0
										? `${missionAlarms.length} mission alarms are active, so tomorrow already has structure.`
										: 'No mission alarms are active yet. Add one to protect your first hour tomorrow.'}
								</Text>
							</View>
						</SectionAccordion>
					</>
				)}

				{statsView === 'insights' && (
					<SectionAccordion
						title="AI Coach Suggestions"
						subtitle="Open only when you want tactical advice instead of the raw score view."
						containerStyle={styles.accordionWrap}
						headerStyle={styles.accordionHeader}
						contentStyle={styles.accordionContent}
						titleStyle={styles.accordionTitle}
						subtitleStyle={styles.accordionSubtitle}
					>
						<View style={styles.card}>
							<View style={styles.insightList}>
								{aiInsights.map((insight, index) => (
									<View key={`${index}-${insight}`} style={styles.insightRow}>
										<View style={styles.insightDot} />
										<Text style={styles.insightText}>{insight}</Text>
									</View>
								))}
							</View>
						</View>
					</SectionAccordion>
				)}

				{statsView === 'wellness' && (
					<SectionAccordion
						title="Emotional Analytics"
						subtitle="Collapse this when you want less reflection and more pure performance data."
						containerStyle={styles.accordionWrap}
						headerStyle={styles.accordionHeader}
						contentStyle={styles.accordionContent}
						titleStyle={styles.accordionTitle}
						subtitleStyle={styles.accordionSubtitle}
					>
						<View style={styles.card}>
							<View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
								<View
									style={{
										width: 50,
										height: 50,
										borderRadius: 25,
										backgroundColor: 'rgba(255,255,255,0.8)',
										alignItems: 'center',
										justifyContent: 'center'
									}}
								>
									<Text style={{ fontSize: 26 }}>{topMood}</Text>
								</View>
								<View style={{ flex: 1 }}>
									<Text style={{ color: brand.colors.ink, fontSize: 14, fontWeight: '700', marginBottom: 2 }}>
										{topMood === '🤩' || topMood === '🙂' ? 'Peak State' : 'Balanced Flow'}
									</Text>
									<Text style={{ color: brand.colors.inkSoft, fontSize: 13, lineHeight: 18 }}>
										You are 68% happier and consistently log {topMood} moods on days you deploy the Deep Shield.
									</Text>
								</View>
							</View>
							<Text style={[styles.radarFoot, { marginTop: 8 }]}>
								Mood vs focus correlation: {moodFocusCorrelation >= 0 ? '+' : ''}
								{moodFocusCorrelation}
							</Text>
							<View style={styles.moodRow}>
								{['😄', '🙂', '😐', '😵'].map((mood) => (
									<Pressable key={mood} style={styles.moodChip} onPress={() => logMood(mood)}>
										<Text style={styles.moodChipText}>{mood}</Text>
									</Pressable>
								))}
							</View>
						</View>
					</SectionAccordion>
				)}

				{statsView === 'insights' && (
					<SectionAccordion
						title="Task Intelligence"
						subtitle="Keep the task reliability details tucked away until you want to inspect them."
						containerStyle={styles.accordionWrap}
						headerStyle={styles.accordionHeader}
						contentStyle={styles.accordionContent}
						titleStyle={styles.accordionTitle}
						subtitleStyle={styles.accordionSubtitle}
					>
						<View style={styles.card}>
							<Text style={styles.radarFoot}>
								AI breakdown attached to {aiBreakdownTasks}/{tasks.length} tasks. Break down long tasks to boost
								completion reliability.
							</Text>
							<Text style={[styles.radarFoot, { marginTop: 8 }]}>
								Pending tasks: {pendingTasks.length} • Completed tasks: {completedTasks.length}
							</Text>
							<View style={styles.reportActions}>
								<Pressable style={styles.reportButton} onPress={handleShareReport}>
									<Ionicons name="share-social-outline" size={16} color={brand.colors.ink} />
									<Text style={styles.reportButtonText}>Share Weekly Report</Text>
								</Pressable>
								<Pressable style={styles.reportButton} onPress={handleUseRecovery}>
									<Ionicons name="shield-checkmark-outline" size={16} color={brand.colors.ink} />
									<Text style={styles.reportButtonText}>Use Recovery ({streakFreezeCredits})</Text>
								</Pressable>
							</View>
						</View>
					</SectionAccordion>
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
	container: {
		flex: 1,
		backgroundColor: brand.colors.canvas
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 112,
		gap: 12
	},
	header: {
		marginBottom: 4
	},
	headerRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: 12
	},
	headerCopy: {
		flex: 1
	},
	headerTitle: {
		color: brand.colors.ink,
		fontSize: 22,
		fontWeight: '900',
		marginBottom: 4
	},
	headerSubtitle: {
		color: brand.colors.inkSoft,
		fontSize: 15,
		lineHeight: 22
	},
	viewSwitchRow: {
		flexDirection: 'row',
		gap: 6,
		padding: 5,
		borderRadius: 18,
		backgroundColor: 'rgba(255,255,255,0.56)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.88)'
	},
	viewChip: {
		flex: 1,
		minWidth: 0,
		borderRadius: 14,
		borderWidth: 1,
		borderColor: 'transparent',
		backgroundColor: 'transparent',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 11,
		paddingHorizontal: 6
	},
	viewChipActive: {
		backgroundColor: 'rgba(255,255,255,0.96)',
		borderColor: 'rgba(255,255,255,0.98)',
		...shadows.soft
	},
	viewChipText: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '800'
	},
	viewChipTextActive: {
		color: brand.colors.ink
	},
	scoreCard: {
		position: 'relative',
		borderRadius: 24,
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.84)',
		overflow: 'hidden',
		padding: 18,
		...shadows.soft
	},
	scoreTop: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 6
	},
	scoreLabel: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1
	},
	scoreValue: {
		color: brand.colors.ink,
		fontSize: 36,
		fontWeight: '900',
		lineHeight: 42
	},
	scoreBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 999,
		backgroundColor: 'rgba(255,255,255,0.82)'
	},
	scoreBadgeText: {
		color: brand.colors.primary,
		fontSize: 12,
		fontWeight: '800'
	},
	scoreSub: {
		color: brand.colors.inkSoft,
		fontSize: 13
	},
	metricsRow: {
		flexDirection: 'row',
		gap: 10
	},
	metricCard: {
		flex: 1,
		borderRadius: 18,
		backgroundColor: 'rgba(255,255,255,0.72)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.9)',
		padding: 14,
		...shadows.soft
	},
	metricTitle: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '700',
		marginBottom: 8
	},
	metricValue: {
		color: brand.colors.ink,
		fontSize: 20,
		fontWeight: '900',
		marginBottom: 3
	},
	metricFoot: {
		color: brand.colors.primary,
		fontSize: 12,
		fontWeight: '700'
	},
	accordionWrap: {
		marginTop: 2
	},
	accordionHeader: {
		marginBottom: 8
	},
	accordionContent: {
		marginTop: 0
	},
	accordionTitle: {
		fontSize: 18,
		fontWeight: '800'
	},
	accordionSubtitle: {
		fontSize: 13,
		lineHeight: 19
	},
	card: {
		borderRadius: 20,
		backgroundColor: 'rgba(255,255,255,0.72)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.9)',
		padding: 14,
		...shadows.soft
	},
	cardTitle: {
		color: brand.colors.ink,
		fontSize: 17,
		fontWeight: '800',
		marginBottom: 10
	},
	weeklyChart: {
		flexDirection: 'row',
		alignItems: 'flex-end',
		justifyContent: 'space-between',
		gap: 8,
		paddingTop: 4
	},
	barWrap: {
		flex: 1,
		alignItems: 'center'
	},
	barTrack: {
		width: 18,
		height: 96,
		borderRadius: 999,
		backgroundColor: 'rgba(34,44,66,0.1)',
		justifyContent: 'flex-end',
		overflow: 'hidden',
		marginBottom: 6
	},
	barFill: {
		width: '100%',
		backgroundColor: brand.colors.primary,
		borderRadius: 999
	},
	barLabel: {
		color: brand.colors.inkSoft,
		fontSize: 11,
		fontWeight: '700'
	},
	radarRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		gap: 18
	},
	radarLabel: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '700',
		marginBottom: 4
	},
	radarValue: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '800',
		marginBottom: 4
	},
	radarFoot: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		lineHeight: 18
	},
	recoveryGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 10,
		marginBottom: 10
	},
	recoveryStat: {
		width: '47%',
		borderRadius: 14,
		backgroundColor: 'rgba(255,255,255,0.82)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.92)',
		padding: 12
	},
	recoveryStatLabel: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		fontWeight: '700',
		marginBottom: 6
	},
	recoveryStatValue: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '900'
	},
	insightList: {
		gap: 8
	},
	insightRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 8
	},
	insightDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: brand.colors.primary,
		marginTop: 6
	},
	insightText: {
		flex: 1,
		color: brand.colors.inkSoft,
		fontSize: 13,
		lineHeight: 20
	},
	moodRow: {
		flexDirection: 'row',
		gap: 8,
		marginTop: 10
	},
	moodChip: {
		borderRadius: 999,
		borderWidth: 1,
		borderColor: brand.colors.border,
		backgroundColor: 'white',
		paddingHorizontal: 10,
		paddingVertical: 6
	},
	moodChipText: {
		fontSize: 14
	},
	reportActions: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 8,
		marginTop: 10
	},
	reportButton: {
		borderRadius: 12,
		borderWidth: 1,
		borderColor: brand.colors.border,
		backgroundColor: 'rgba(255,255,255,0.9)',
		paddingHorizontal: 10,
		paddingVertical: 8,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6
	},
	reportButtonText: {
		color: brand.colors.ink,
		fontSize: 12,
		fontWeight: '700'
	}
})
