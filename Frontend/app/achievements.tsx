import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function AchievementsScreen() {
	const { xp, level, badges, quests, daysConsecutive, addXp } = useAppContext()
	const [activeTab, setActiveTab] = useState<'badges' | 'quests' | 'streak'>('badges')

	const currentLevelXpFloor = (level - 1) * 250
	const nextLevelXpTarget = level * 250
	const xpInCurrentLevel = xp - currentLevelXpFloor
	const levelProgressPercent = Math.min(Math.round((xpInCurrentLevel / 250) * 100), 100)

	const unlockedBadgesCount = badges.filter((b) => b.unlocked).length

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Achievements & Ranks</Text>
				<View style={styles.xpPill}>
					<Ionicons name="sparkles" size={14} color={brand.colors.primary} />
					<Text style={styles.xpPillText}>{xp} XP</Text>
				</View>
			</View>

			{/* Level Progress Hero */}
			<View style={styles.levelCard}>
				<View style={styles.levelTopRow}>
					<View style={styles.levelBadge}>
						<Text style={styles.levelNumber}>{level}</Text>
					</View>
					<View style={styles.levelInfo}>
						<Text style={styles.rankTitle}>
							{level >= 10 ? 'Ascended Sage' : level >= 5 ? 'Disciplined Sage' : 'Apprentice Scholar'}
						</Text>
						<Text style={styles.rankSub}>
							{250 - xpInCurrentLevel} XP until Level {level + 1}
						</Text>
					</View>
					<View style={styles.flameWrap}>
						<Text style={styles.flameText}>🔥 {daysConsecutive}d</Text>
					</View>
				</View>

				<View style={styles.progressBarTrack}>
					<View style={[styles.progressBarFill, { width: `${levelProgressPercent}%` }]} />
				</View>
				<View style={styles.progressLabels}>
					<Text style={styles.progressLabelText}>{xpInCurrentLevel} XP</Text>
					<Text style={styles.progressLabelText}>250 XP</Text>
				</View>
			</View>

			{/* Navigation Tabs */}
			<View style={styles.segmentedRow}>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'badges' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('badges')}
				>
					<Text style={[styles.segmentText, activeTab === 'badges' && styles.segmentTextActive]}>
						Badges ({unlockedBadgesCount}/{badges.length})
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'quests' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('quests')}
				>
					<Text style={[styles.segmentText, activeTab === 'quests' && styles.segmentTextActive]}>
						Quests ({quests.filter((q) => q.completed).length}/{quests.length})
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'streak' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('streak')}
				>
					<Text style={[styles.segmentText, activeTab === 'streak' && styles.segmentTextActive]}>
						Streak
					</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{activeTab === 'badges' && (
					<View style={styles.badgeGrid}>
						{badges.map((badge) => {
							const progressPct = Math.min(Math.round((badge.progress / badge.maxProgress) * 100), 100)
							return (
								<View key={badge.id} style={[styles.badgeCard, !badge.unlocked && styles.badgeCardLocked]}>
									<View
										style={[
											styles.badgeIconCircle,
											badge.unlocked ? styles.badgeIconCircleUnlocked : styles.badgeIconCircleLocked
										]}
									>
										<Ionicons
											name={badge.icon as any}
											size={28}
											color={badge.unlocked ? brand.colors.primary : brand.colors.inkSoft}
										/>
									</View>
									<Text style={styles.badgeTitle}>{badge.title}</Text>
									<Text style={styles.badgeDesc}>{badge.desc}</Text>

									{badge.unlocked ? (
										<View style={styles.unlockedTag}>
											<Ionicons name="checkmark-circle" size={12} color={brand.colors.primary} />
											<Text style={styles.unlockedTagText}>Unlocked</Text>
										</View>
									) : (
										<View style={styles.badgeProgressWrap}>
											<View style={styles.badgeProgressTrack}>
												<View style={[styles.badgeProgressFill, { width: `${progressPct}%` }]} />
											</View>
											<Text style={styles.badgeProgressText}>
												{badge.progress}/{badge.maxProgress}
											</Text>
										</View>
									)}
								</View>
							)
						})}
					</View>
				)}

				{activeTab === 'quests' && (
					<View style={styles.questsList}>
						<Text style={styles.sectionHeading}>Daily & Weekly Study Quests</Text>
						{quests.map((quest) => {
							const progressPct = Math.min(Math.round((quest.progress / quest.total) * 100), 100)
							return (
								<View key={quest.id} style={styles.questCard}>
									<View style={styles.questTopRow}>
										<View style={styles.questInfo}>
											<Text style={styles.questTitle}>{quest.title}</Text>
											<Text style={styles.questReward}>+{quest.xpReward} XP</Text>
										</View>
										{quest.completed ? (
											<View style={styles.questDonePill}>
												<Ionicons name="checkmark-circle" size={16} color={brand.colors.primary} />
												<Text style={styles.questDoneText}>Done</Text>
											</View>
										) : (
											<Pressable
												style={styles.claimBtn}
												onPress={() => {
													addXp(quest.xpReward)
													Alert.alert('Quest Progress', 'Keep going! Complete focus blocks to advance.')
												}}
											>
												<Text style={styles.claimBtnText}>In Progress</Text>
											</Pressable>
										)}
									</View>

									<View style={styles.questTrack}>
										<View style={[styles.questFill, { width: `${progressPct}%` }]} />
									</View>
									<Text style={styles.questProgressLabel}>
										{quest.progress} / {quest.total} Completed
									</Text>
								</View>
							)
						})}
					</View>
				)}

				{activeTab === 'streak' && (
					<View style={styles.streakSection}>
						<View style={styles.streakBanner}>
							<Text style={styles.streakGiant}>{daysConsecutive}</Text>
							<Text style={styles.streakBannerHeading}>Day Unbroken Streak</Text>
							<Text style={styles.streakBannerBody}>
								{daysConsecutive >= 7
									? 'Remarkable consistency! You are in the top 5% of dedicated students.'
									: 'Every consecutive day locks in deeper neuroplastic focus. Protect today’s chain!'}
							</Text>
						</View>

						<View style={styles.streakCard}>
							<Text style={styles.cardHeading}>Recent 7-Day Consistency</Text>
							<View style={styles.dayCirclesRow}>
								{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
									const isDone = idx <= Math.min(daysConsecutive, 6)
									return (
										<View key={day} style={styles.dayCol}>
											<View style={[styles.dayCircle, isDone && styles.dayCircleDone]}>
												<Ionicons
													name={isDone ? 'flame' : 'ellipse-outline'}
													size={18}
													color={isDone ? '#e67e22' : brand.colors.border}
												/>
											</View>
											<Text style={styles.dayColLabel}>{day}</Text>
										</View>
									)
								})}
							</View>
						</View>
					</View>
				)}
			</ScrollView>
		</SafeAreaView>
	)
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: brand.colors.canvas
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 10
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	xpPill: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999
	},
	xpPillText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	levelCard: {
		backgroundColor: brand.colors.surface,
		marginHorizontal: 20,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		marginBottom: 12,
		...shadows.soft
	},
	levelTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		marginBottom: 14
	},
	levelBadge: {
		width: 48,
		height: 48,
		borderRadius: 24,
		backgroundColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center'
	},
	levelNumber: {
		fontSize: 22,
		fontWeight: '900',
		color: brand.colors.ink
	},
	levelInfo: {
		flex: 1
	},
	rankTitle: {
		fontSize: 17,
		fontWeight: '900',
		color: brand.colors.ink
	},
	rankSub: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	flameWrap: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 999
	},
	flameText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	progressBarTrack: {
		height: 8,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 4,
		overflow: 'hidden'
	},
	progressBarFill: {
		height: '100%',
		backgroundColor: brand.colors.primary,
		borderRadius: 4
	},
	progressLabels: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginTop: 6
	},
	progressLabelText: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		fontWeight: '600'
	},
	segmentedRow: {
		flexDirection: 'row',
		marginHorizontal: 20,
		marginBottom: 12,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 999,
		padding: 4
	},
	segmentBtn: {
		flex: 1,
		paddingVertical: 9,
		borderRadius: 999,
		alignItems: 'center'
	},
	segmentBtnActive: {
		backgroundColor: brand.colors.surface,
		...shadows.soft
	},
	segmentText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	segmentTextActive: {
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingBottom: 48
	},
	badgeGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
		justifyContent: 'space-between'
	},
	badgeCard: {
		width: '48%',
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		alignItems: 'center',
		...shadows.soft
	},
	badgeCardLocked: {
		opacity: 0.65,
		backgroundColor: 'rgba(255,255,255,0.7)'
	},
	badgeIconCircle: {
		width: 56,
		height: 56,
		borderRadius: 28,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 10
	},
	badgeIconCircleUnlocked: {
		backgroundColor: brand.colors.surfaceSoft
	},
	badgeIconCircleLocked: {
		backgroundColor: brand.colors.canvas
	},
	badgeTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		textAlign: 'center',
		marginBottom: 4
	},
	badgeDesc: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		lineHeight: 16,
		marginBottom: 10
	},
	unlockedTag: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 999
	},
	unlockedTagText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.primary
	},
	badgeProgressWrap: {
		width: '100%',
		alignItems: 'center'
	},
	badgeProgressTrack: {
		width: '100%',
		height: 4,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 2,
		overflow: 'hidden'
	},
	badgeProgressFill: {
		height: '100%',
		backgroundColor: brand.colors.inkSoft
	},
	badgeProgressText: {
		fontSize: 10,
		color: brand.colors.inkSoft,
		marginTop: 4,
		fontWeight: '700'
	},
	questsList: {
		gap: 12
	},
	sectionHeading: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 6
	},
	questCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 18,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	questTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12
	},
	questInfo: {
		flex: 1
	},
	questTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	questReward: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.primary,
		marginTop: 2
	},
	questDonePill: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 5,
		borderRadius: 999
	},
	questDoneText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.primary
	},
	claimBtn: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999
	},
	claimBtnText: {
		fontSize: 11,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	questTrack: {
		height: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 3,
		overflow: 'hidden'
	},
	questFill: {
		height: '100%',
		backgroundColor: brand.colors.primary
	},
	questProgressLabel: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		fontWeight: '600',
		marginTop: 6
	},
	streakSection: {
		gap: 14
	},
	streakBanner: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 24,
		alignItems: 'center',
		...shadows.soft
	},
	streakGiant: {
		fontSize: 54,
		fontWeight: '900',
		color: '#e67e22'
	},
	streakBannerHeading: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink,
		marginTop: 4,
		marginBottom: 8
	},
	streakBannerBody: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		lineHeight: 19
	},
	streakCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		...shadows.soft
	},
	cardHeading: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 14
	},
	dayCirclesRow: {
		flexDirection: 'row',
		justifyContent: 'space-between'
	},
	dayCol: {
		alignItems: 'center',
		gap: 6
	},
	dayCircle: {
		width: 38,
		height: 38,
		borderRadius: 19,
		backgroundColor: brand.colors.canvas,
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	dayCircleDone: {
		backgroundColor: 'rgba(230, 126, 34, 0.15)',
		borderColor: '#e67e22'
	},
	dayColLabel: {
		fontSize: 11,
		fontWeight: '700',
		color: brand.colors.inkSoft
	}
})
