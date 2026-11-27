import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Animated, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'

import { brand, shadows } from '@/constants/brand'
import { getAppBrandVisual } from '@/constants/app-brand'
import { useAppContext } from '../../context/AppContext'
import type { AppType, PersonaType } from '../../context/AppContext'
import { useMarketContext } from '../../context/MarketContext'
import { HeaderNavButton } from '@/components/header-nav-button'
import { SectionAccordion } from '@/components/section-accordion'
import { QuickAddFab } from '@/components/quick-add-fab'
import { useFabScroll } from '@/hooks/use-fab-scroll'
import { EmergencyUnlockModal } from '@/components/emergency-unlock-modal'

const LIMIT_STEP_MINUTES = 15
const REMINDER_LOG_STEP_MINUTES = 10
const UI_SCALE = 0.9

function ds(value: number) {
	return Math.round(value * UI_SCALE)
}

type UsageRow = AppType & {
	remainingMinutes: number
	usageRatio: number
	hasReachedLimit: boolean
	nearLimit: boolean
}

function formatDuration(totalMinutes: number) {
	if (totalMinutes <= 0) return '0m'
	const hours = Math.floor(totalMinutes / 60)
	const minutes = totalMinutes % 60
	if (hours === 0) return `${minutes}m`
	if (minutes === 0) return `${hours}h`
	return `${hours}h ${minutes}m`
}

function truncate(value: string, maxLength: number) {
	if (value.length <= maxLength) return value
	return `${value.slice(0, maxLength - 1).trim()}…`
}

function buildPersonaCoachLine(persona: PersonaType, taskTitle?: string | null) {
	const taskNote = taskTitle ? `Return to ${truncate(taskTitle, 28)}.` : 'Pick one small action and restart.'

	switch (persona) {
		case 'Mom':
			return `Breathe first, then be gentle with yourself. ${taskNote}`
		case 'Drill Sergeant':
			return `Stay sharp. Distraction is not the mission. ${taskNote}`
		case 'Toxic Boss':
			return `Clock is ticking on your targets. Refocus now: ${taskNote}`
		case 'Stoic Sensei':
			return `The urge will pass if you do not feed it. ${taskNote}`
		default:
			return taskNote
	}
}

function buildReminderText(
	persona: PersonaType,
	app: UsageRow,
	pendingTaskCount: number,
	nextTaskTitle?: string | null
) {
	const debtNote = app.focusDebtMinutes > 0 ? ` Focus debt is now ${formatDuration(app.focusDebtMinutes)}.` : ''
	const nextTaskNote = nextTaskTitle
		? truncate(nextTaskTitle, 30)
		: pendingTaskCount > 0
			? 'one open task'
			: 'the calm you already built'

	switch (persona) {
		case 'Mom':
			return `${app.name} has taken ${formatDuration(app.todayUsageMinutes)} today.${debtNote} Come back softly and finish ${nextTaskNote}.`
		case 'Drill Sergeant':
			return `${app.name} is at ${formatDuration(app.todayUsageMinutes)}. ${pendingTaskCount > 0 ? `${pendingTaskCount} tasks are still open.` : 'Your list is clear.'}${debtNote} Re-enter the mission now.`
		case 'Toxic Boss':
			return `${app.name} consumed ${formatDuration(app.todayUsageMinutes)}. We have commitments to deliver: ${nextTaskNote}.${debtNote}`
		case 'Stoic Sensei':
			return `You have given ${app.name} ${formatDuration(app.todayUsageMinutes)} today. ${pendingTaskCount > 0 ? `There are ${pendingTaskCount} unfinished responsibilities.` : 'The work for today is settled.'}${debtNote}`
		default:
			return `${app.name} is at ${formatDuration(app.todayUsageMinutes)} today.${debtNote}`
	}
}

export default function WardenScreen() {
	const {
		blockedApps,
		toggleAppLock,
		nuclearMode,
		setNuclearMode,
		updateAppDailyLimit,
		logAppUsage,
		tasks,
		persona,
		setActiveTaskId
	} = useAppContext()
	const {
		blockerProfiles,
		activeProfileId,
		websiteRules,
		frictionEnabled,
		frictionDelaySeconds,
		streakFreezeCredits,
		applyBlockerProfile,
		toggleWebsiteRule,
		setFrictionSettings,
		applyRecoveryDay
	} = useMarketContext()

	const { isFabVisible, onScroll } = useFabScroll(30)
	const [pendingUnlockAppId, setPendingUnlockAppId] = useState<string | null>(null)
	const [globalToggleIntent, setGlobalToggleIntent] = useState<'enable' | 'disable' | null>(null)
	const [breatheLeft, setBreatheLeft] = useState(0)
	const [showEmergencyModal, setShowEmergencyModal] = useState(false)
	const scaleAnim = useRef(new Animated.Value(1)).current
	const intentBreathScale = useRef(new Animated.Value(1)).current

	const appUsage = useMemo<UsageRow[]>(
		() =>
			blockedApps.map((app) => {
				const remainingMinutes = Math.max(app.dailyLimitMinutes - app.todayUsageMinutes, 0)
				const usageRatio =
					app.dailyLimitMinutes > 0 ? Math.min(app.todayUsageMinutes / app.dailyLimitMinutes, 1) : 0

				return {
					...app,
					remainingMinutes,
					usageRatio,
					hasReachedLimit: app.todayUsageMinutes >= app.dailyLimitMinutes,
					nearLimit: usageRatio >= 0.75
				}
			}),
		[blockedApps]
	)

	const pendingTasks = useMemo(() => tasks.filter((task) => !task.isCompleted), [tasks])
	const firstPendingTask = pendingTasks[0] ?? null
	const pendingTaskCount = pendingTasks.length
	const reminderPrimaryLabel = firstPendingTask ? `Start ${truncate(firstPendingTask.title, 18)}` : 'Add a task'
	const isActivatingShield = pendingUnlockAppId === 'ALL_ON'

	const reminderApps = useMemo(() => {
		const topRisk = appUsage.filter((app) => app.locked && (app.nearLimit || app.focusDebtMinutes > 0))
		if (topRisk.length > 0) {
			return topRisk.sort(
				(a, b) => b.focusDebtMinutes + b.todayUsageMinutes - (a.focusDebtMinutes + a.todayUsageMinutes)
			)
		}
		return [...appUsage].sort((a, b) => b.usageRatio - a.usageRatio).slice(0, 2)
	}, [appUsage])

	const totalUsageMinutes = appUsage.reduce((sum, app) => sum + app.todayUsageMinutes, 0)
	const totalFocusDebtMinutes = appUsage.reduce((sum, app) => sum + app.focusDebtMinutes, 0)
	const blockedWebsiteCount = websiteRules.filter((rule) => rule.blocked).length
	const lockedAppsCount = appUsage.filter((app) => app.locked).length
	const highestDebtApp =
		appUsage
			.filter((app) => app.focusDebtMinutes > 0)
			.sort((a, b) => b.focusDebtMinutes - a.focusDebtMinutes)[0] ?? null
	const extraDebtDelaySeconds =
		totalFocusDebtMinutes > 0 ? Math.min(30, Math.ceil(totalFocusDebtMinutes / 10) * 5) : 0
	const effectiveFrictionDelay = frictionEnabled ? frictionDelaySeconds + extraDebtDelaySeconds : 0
	const frictionLabel = !frictionEnabled
		? 'Soft exit'
		: frictionDelaySeconds > 10
			? `Strict • ${effectiveFrictionDelay}s`
			: `Reflect • ${effectiveFrictionDelay}s`

	useEffect(() => {
		if (breatheLeft <= 0) return

		Animated.sequence([
			Animated.timing(scaleAnim, { toValue: 1.5, duration: 4500, useNativeDriver: true }),
			Animated.timing(scaleAnim, { toValue: 1, duration: 4500, useNativeDriver: true })
		]).start()

		const timer = setTimeout(() => {
			if (breatheLeft === 1) {
				if (pendingUnlockAppId === 'ALL') {
					setNuclearMode(false)
				} else if (pendingUnlockAppId === 'ALL_ON') {
					setNuclearMode(true)
				} else if (pendingUnlockAppId) {
					toggleAppLock(pendingUnlockAppId)
				}
				setPendingUnlockAppId(null)
			}
			setBreatheLeft((prev) => prev - 1)
		}, 1000)

		return () => clearTimeout(timer)
	}, [breatheLeft, pendingUnlockAppId, scaleAnim, setNuclearMode, toggleAppLock])

	useEffect(() => {
		if (!globalToggleIntent) {
			intentBreathScale.stopAnimation()
			intentBreathScale.setValue(1)
			return
		}

		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(intentBreathScale, {
					toValue: 1.14,
					duration: 1800,
					useNativeDriver: true
				}),
				Animated.timing(intentBreathScale, {
					toValue: 1,
					duration: 1800,
					useNativeDriver: true
				})
			])
		)

		loop.start()

		return () => {
			loop.stop()
			intentBreathScale.stopAnimation()
			intentBreathScale.setValue(1)
		}
	}, [globalToggleIntent, intentBreathScale])

	const resetFrictionModal = () => {
		setBreatheLeft(0)
		setPendingUnlockAppId(null)
		setGlobalToggleIntent(null)
	}

	const handleToggleLock = (appId: string, currentlyLocked: boolean) => {
		if (currentlyLocked && frictionEnabled && nuclearMode) {
			setPendingUnlockAppId(appId)
			setBreatheLeft(effectiveFrictionDelay)
		} else {
			toggleAppLock(appId)
		}
	}

	const handleGlobalToggle = () => {
		setGlobalToggleIntent(nuclearMode ? 'disable' : 'enable')
	}

	const handleConfirmGlobalToggle = () => {
		const intent = globalToggleIntent
		if (!intent) return

		setGlobalToggleIntent(null)

		if (frictionEnabled) {
			setPendingUnlockAppId(intent === 'enable' ? 'ALL_ON' : 'ALL')
			setBreatheLeft(effectiveFrictionDelay)
			return
		}

		setNuclearMode(intent === 'enable')
	}

	const handleDeflectToReview = () => {
		resetFrictionModal()
		router.push('/flashcards')
	}

	const handleDeflectToTask = () => {
		resetFrictionModal()

		if (firstPendingTask) {
			setActiveTaskId(firstPendingTask.id)
			router.push('/pomodoro')
		} else {
			router.push('/modal')
		}
	}

	const handleQuickSOS = () => {
		resetFrictionModal()
		Alert.alert(
			'SOS quick help',
			'1. Put the phone face down.\n2. Take 3 slow breaths.\n3. Start a 5-minute comeback task, not a perfect one.'
		)
	}

	const handleLimitAdjust = (appId: string, nextLimitMinutes: number) => {
		updateAppDailyLimit(appId, nextLimitMinutes)
	}

	const handleReminderPrimary = () => {
		if (firstPendingTask) {
			handleDeflectToTask()
			return
		}
		router.push('/modal')
	}

	const handleUseRecovery = () => {
		const applied = applyRecoveryDay()
		Alert.alert(
			applied ? 'Recovery applied' : 'Recovery unavailable',
			applied ? 'Today is protected and your streak stays alive.' : 'No recovery credit is available right now.'
		)
	}

	return (
		<SafeAreaView style={styles.container}>
			<LinearGradient colors={['#b2ecd2', '#eaf9f3']} style={StyleSheet.absoluteFillObject} />

			{breatheLeft > 0 && (
				<Modal transparent animationType="fade">
					<View style={styles.breatheOverlay}>
						<LinearGradient colors={['#b2ecd2', '#eaf9f3']} style={StyleSheet.absoluteFillObject} />
						<Animated.View style={[styles.breatheCircle, { transform: [{ scale: scaleAnim }] }]} />
						<Text style={styles.breatheTitle}>{isActivatingShield ? 'Breathe to Lock In' : 'Breathe to Unlock'}</Text>
						<Text style={styles.breatheSub}>
							{isActivatingShield
								? `Settle in before you enter focus mode. ${buildPersonaCoachLine(persona, firstPendingTask?.title)}`
								: `${buildPersonaCoachLine(persona, firstPendingTask?.title)} Wait ${breatheLeft} seconds before leaving focus.`}
						</Text>
						<Text style={styles.breatheCount}>{breatheLeft}</Text>

						<View style={styles.breatheActions}>
							<Pressable style={styles.deflectButton} onPress={handleDeflectToTask}>
								<Ionicons name="flash" size={18} color="white" />
								<Text style={styles.deflectButtonText}>
									{firstPendingTask ? `Do ${truncate(firstPendingTask.title, 26)}` : 'Add a comeback task'}
								</Text>
							</Pressable>
							<Pressable style={styles.softActionButton} onPress={handleDeflectToReview}>
								<Ionicons name="layers-outline" size={18} color={brand.colors.ink} />
								<Text style={styles.softActionButtonText}>Review study cards</Text>
							</Pressable>
							<Pressable style={styles.sosButton} onPress={handleQuickSOS}>
								<Ionicons name="heart-circle-outline" size={18} color={brand.colors.primary} />
								<Text style={styles.sosButtonText}>SOS quick help</Text>
							</Pressable>
						</View>
					</View>
				</Modal>
			)}

			{globalToggleIntent && (
				<Modal transparent animationType="fade">
					<View style={styles.breatheOverlay}>
						<LinearGradient colors={['#b2ecd2', '#eaf9f3']} style={StyleSheet.absoluteFillObject} />
						<View style={styles.intentCard}>
							<View
								style={[
									styles.intentIconWrap,
									globalToggleIntent === 'disable' && styles.intentIconWrapWarning
								]}
							>
								<Ionicons
									name={globalToggleIntent === 'enable' ? 'shield-checkmark-outline' : 'shield-half-outline'}
									size={30}
									color={brand.colors.primary}
								/>
							</View>
							<Text style={styles.intentEyebrow}>
								{globalToggleIntent === 'enable' ? 'TURN ON PROTECTION' : 'TURN OFF PROTECTION'}
							</Text>
							<Text style={styles.intentTitle}>
								{globalToggleIntent === 'enable' ? 'Lock in your focus shield' : 'Leave focus mode?'}
							</Text>
							<Text style={styles.intentBody}>
								{globalToggleIntent === 'enable'
									? `We’ll protect your selected apps and sites, then help you settle in before the session starts. ${buildPersonaCoachLine(persona, firstPendingTask?.title)}`
									: `You’re about to loosen the shield and reopen distractions. ${buildPersonaCoachLine(persona, firstPendingTask?.title)}`}
							</Text>

							<View style={styles.intentBreathPanel}>
								<Animated.View
									style={[styles.intentBreathOrb, { transform: [{ scale: intentBreathScale }] }]}
								/>
								<View style={styles.intentBreathCopy}>
									<Text style={styles.intentBreathTitle}>
										{globalToggleIntent === 'enable' ? 'Take one slow breath before locking in' : 'Take one slow breath before stepping out'}
									</Text>
									<Text style={styles.intentBreathSub}>
										Inhale for 4, hold softly, then exhale for 4. Let the next step feel chosen, not rushed.
									</Text>
								</View>
							</View>

							<View style={styles.intentMetricsRow}>
								<View style={styles.intentMetric}>
									<Text style={styles.intentMetricValue}>
										{globalToggleIntent === 'enable' ? lockedAppsCount : formatDuration(totalFocusDebtMinutes)}
									</Text>
									<Text style={styles.intentMetricLabel}>
										{globalToggleIntent === 'enable' ? 'apps ready' : 'focus debt'}
									</Text>
								</View>
								<View style={styles.intentMetric}>
									<Text style={styles.intentMetricValue}>
										{globalToggleIntent === 'enable' ? blockedWebsiteCount : pendingTaskCount}
									</Text>
									<Text style={styles.intentMetricLabel}>
										{globalToggleIntent === 'enable' ? 'sites blocked' : 'open tasks'}
									</Text>
								</View>
								<View style={styles.intentMetric}>
									<Text style={styles.intentMetricValue}>
										{globalToggleIntent === 'enable'
											? frictionEnabled
												? `${effectiveFrictionDelay}s`
												: 'Now'
											: frictionLabel}
									</Text>
									<Text style={styles.intentMetricLabel}>
										{globalToggleIntent === 'enable' ? 'settle-in' : 'exit mode'}
									</Text>
								</View>
							</View>

							<View style={styles.breatheActions}>
								<Pressable style={styles.deflectButton} onPress={handleConfirmGlobalToggle}>
									<Ionicons
										name={globalToggleIntent === 'enable' ? 'lock-closed-outline' : 'lock-open-outline'}
										size={18}
										color="white"
									/>
									<Text style={styles.deflectButtonText}>
										{globalToggleIntent === 'enable' ? 'Turn on shield' : 'Turn off shield'}
									</Text>
								</Pressable>
								<Pressable
									style={styles.softActionButton}
									onPress={globalToggleIntent === 'enable' ? handleDeflectToTask : handleDeflectToReview}
								>
									<Ionicons
										name={globalToggleIntent === 'enable' ? 'flash-outline' : 'layers-outline'}
										size={18}
										color={brand.colors.ink}
									/>
									<Text style={styles.softActionButtonText}>
										{globalToggleIntent === 'enable'
											? firstPendingTask
												? `Do ${truncate(firstPendingTask.title, 24)}`
												: 'Add a comeback task'
											: 'Review study cards'}
									</Text>
								</Pressable>
								<Pressable style={styles.sosButton} onPress={resetFrictionModal}>
									<Ionicons name="close-outline" size={18} color={brand.colors.primary} />
									<Text style={styles.sosButtonText}>
										{globalToggleIntent === 'enable' ? 'Not now' : 'Stay locked in'}
									</Text>
								</Pressable>
							</View>
						</View>
					</View>
				</Modal>
			)}

			<ScrollView
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
				onScroll={onScroll}
				scrollEventThrottle={16}
			>
				<View style={styles.heroHeaderRow}>
					<View style={styles.heroCopy}>
						<Text style={styles.heroHeader}>Focus shield</Text>
						<Text style={styles.heroSub}>Choose which apps and websites step aside when you enter focus mode.</Text>
					</View>
					<HeaderNavButton icon="close" fallbackHref="/(tabs)" />
				</View>

				<View style={styles.mainCard}>
					<View style={styles.cardTopLeft}>
						<Text style={styles.cardTopTitle}>App usage tracking</Text>
						<Text style={styles.cardTopSub}>
							Track your app time with smart reminders, focus debt, and short recovery friction while protection
							stays on.
						</Text>
					</View>
					<View style={styles.blockCircle}>
						<Text style={styles.blockCircleText}>BLOCK</Text>
						<Switch
							trackColor={{ false: '#ccc', true: '#fff' }}
							thumbColor={nuclearMode ? brand.colors.primary : '#fff'}
							value={nuclearMode}
							onValueChange={handleGlobalToggle}
						/>
					</View>

					{nuclearMode && (
						<Pressable
							style={styles.emergencyPillBtn}
							onPress={() => setShowEmergencyModal(true)}
						>
							<Ionicons name="warning-outline" size={13} color="#c0392b" />
							<Text style={styles.emergencyPillText}>Emergency Unlock (60s cooldown)</Text>
						</Pressable>
					)}

					<View style={styles.appList}>
						{appUsage.map((app) => {
							const visual = getAppBrandVisual(app.name)
							const progressPercent = Math.min(Math.max(app.usageRatio * 100, 0), 100)
							return (
								<Pressable
									key={app.id}
									style={[styles.appRow, !app.locked && styles.appRowUnlocked]}
									onPress={() => handleToggleLock(app.id, app.locked)}
								>
									<View style={styles.appIconWrap}>
										<Ionicons
											name={app.icon as React.ComponentProps<typeof Ionicons>['name']}
											size={20}
											color={visual.iconColor}
										/>
									</View>
										<View style={styles.appCol}>
											<View style={styles.appRowHeader}>
												<Text style={styles.appName}>{app.name}</Text>
												<Text style={styles.appUsage}>{formatDuration(app.todayUsageMinutes)}</Text>
											</View>
										<View style={[styles.appBarTrack, { backgroundColor: visual.progressTrack }]}>
											<View
												style={[
													styles.appBarFill,
													{
														width: progressPercent > 0 ? `${progressPercent}%` : ds(12),
														backgroundColor: visual.progressColor
													}
												]}
											/>
										</View>
									</View>
								</Pressable>
							)
						})}
					</View>

					<View style={styles.summaryChipsContainer}>
						<View style={styles.summaryChip}>
							<Ionicons name="shield-checkmark-outline" size={14} color={brand.colors.primary} />
							<Text style={styles.summaryChipText} numberOfLines={1}>
								{appUsage.filter((app) => app.locked).length} apps selected
							</Text>
						</View>
						<View style={styles.summaryChip}>
							<Ionicons name="globe-outline" size={14} color={brand.colors.primary} />
							<Text style={styles.summaryChipText} numberOfLines={1}>{blockedWebsiteCount} sites blocked</Text>
						</View>
						<View style={styles.summaryChip}>
							<Ionicons name="time-outline" size={14} color={brand.colors.primary} />
							<Text style={styles.summaryChipText} numberOfLines={1}>{formatDuration(totalUsageMinutes)} used today</Text>
						</View>
					</View>

					<Text style={styles.frictionEyebrow}>EXIT FRICTION</Text>
					<View style={styles.frictionTabs}>
						<Pressable
							style={[styles.frictionTab, !frictionEnabled && styles.frictionTabActive]}
							onPress={() => setFrictionSettings(false, 0)}
						>
							<Text style={[styles.frictionTabText, !frictionEnabled && styles.frictionTabTextActive]}>Soft</Text>
						</Pressable>
						<Pressable
							style={[
								styles.frictionTab,
								frictionEnabled && frictionDelaySeconds === 10 && styles.frictionTabActive
							]}
							onPress={() => setFrictionSettings(true, 10)}
						>
							<Text
								style={[
									styles.frictionTabText,
									frictionEnabled && frictionDelaySeconds === 10 && styles.frictionTabTextActive
								]}
							>
								Reflect
							</Text>
						</Pressable>
						<Pressable
							style={[
								styles.frictionTab,
								frictionEnabled && frictionDelaySeconds > 10 && styles.frictionTabActive
							]}
							onPress={() => setFrictionSettings(true, 30)}
						>
							<Text
								style={[
									styles.frictionTabText,
									frictionEnabled && frictionDelaySeconds > 10 && styles.frictionTabTextActive
								]}
							>
								Strict
							</Text>
						</Pressable>
					</View>
					<Text style={styles.frictionSub}>
						Reflect adds a short pause before you leave the session.
						{extraDebtDelaySeconds > 0 ? ` Focus debt adds +${extraDebtDelaySeconds}s until you pay it down.` : ''}
					</Text>

					{totalFocusDebtMinutes > 0 && (
						<View style={styles.debtBanner}>
							<View style={styles.debtBannerLeft}>
								<Ionicons name="warning-outline" size={18} color={brand.colors.primary} />
								<View style={styles.debtBannerCopy}>
									<Text style={styles.debtBannerTitle}>Focus debt: {formatDuration(totalFocusDebtMinutes)}</Text>
									<Text style={styles.debtBannerText}>
										{highestDebtApp
											? `${highestDebtApp.name} is carrying the most debt right now.`
											: 'A short focus session will start paying this down.'}
									</Text>
								</View>
							</View>
							<Pressable style={styles.debtBannerButton} onPress={handleDeflectToTask}>
								<Text style={styles.debtBannerButtonText}>Pay it down</Text>
							</Pressable>
						</View>
					)}
				</View>

				<SectionAccordion
					title="Shield Modes"
					subtitle="Preset combinations for study, sleep, exam pressure, and gentle recovery."
					containerStyle={styles.sectionBlock}
					headerStyle={styles.sectionAccordionHeader}
					contentStyle={styles.sectionAccordionContent}
					titleStyle={styles.sectionTitle}
					subtitleStyle={styles.sectionSub}
				>
					<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.profileRow}>
						{blockerProfiles.map((profile) => {
							const active = activeProfileId === profile.id
							return (
								<Pressable
									key={profile.id}
									style={[styles.profileCard, active && styles.profileCardActive]}
									onPress={() => applyBlockerProfile(profile.id)}
								>
									<Text style={[styles.profileName, active && styles.profileNameActive]}>{profile.name}</Text>
									<Text style={[styles.profileDescription, active && styles.profileDescriptionActive]}>
										{profile.description}
									</Text>
									<Text style={[styles.profileMeta, active && styles.profileMetaActive]}>
										{profile.lockedAppIds.length} apps • {profile.blockedWebsiteIds.length} sites •{' '}
										{profile.frictionDelaySeconds}s
									</Text>
								</Pressable>
							)
						})}
					</ScrollView>
				</SectionAccordion>

				<SectionAccordion
					title="Individual App Limits"
					subtitle="Set how many hours each app can be used, individually."
					containerStyle={styles.sectionBlock}
					headerStyle={styles.sectionAccordionHeader}
					contentStyle={styles.sectionAccordionContent}
					titleStyle={styles.sectionTitle}
					subtitleStyle={styles.sectionSub}
				>
					<View style={styles.limitsCard}>
						{appUsage.map((app, index) => {
							const visual = getAppBrandVisual(app.name)
							return (
								<View key={app.id} style={[styles.limitRow, index === appUsage.length - 1 && styles.limitRowLast]}>
									<View style={styles.limitTop}>
										<View style={styles.limitLeft}>
											<View style={styles.limitIconWrap}>
												<Ionicons
													name={app.icon as React.ComponentProps<typeof Ionicons>['name']}
													size={16}
													color={visual.iconColor}
												/>
											</View>
											<View style={styles.limitCopy}>
												<Text style={styles.limitName}>{app.name}</Text>
												<Text style={[styles.limitRemaining, app.hasReachedLimit && styles.limitRemainingAlert]}>
													{app.hasReachedLimit ? 'Limit reached' : `${formatDuration(app.remainingMinutes)} left`}
													{app.focusDebtMinutes > 0 ? ` • debt ${formatDuration(app.focusDebtMinutes)}` : ''}
												</Text>
											</View>
										</View>
									</View>

									<View style={styles.limitActionsRow}>
										<Pressable
											style={styles.limitActionButton}
											onPress={() => handleLimitAdjust(app.id, app.dailyLimitMinutes - LIMIT_STEP_MINUTES)}
										>
											<Ionicons name="remove" size={16} color={brand.colors.inkSoft} />
											<Text style={styles.limitActionText}>15m</Text>
										</Pressable>
										<Text style={styles.limitValue}>{formatDuration(app.dailyLimitMinutes)} / day</Text>
										<Pressable
											style={styles.limitActionButton}
											onPress={() => handleLimitAdjust(app.id, app.dailyLimitMinutes + LIMIT_STEP_MINUTES)}
										>
											<Ionicons name="add" size={16} color={brand.colors.inkSoft} />
											<Text style={styles.limitActionText}>15m</Text>
										</Pressable>
									</View>
								</View>
							)
						})}
					</View>
				</SectionAccordion>

				<SectionAccordion
					title="Blocking Reminders"
					subtitle="Persona-powered nudges when usage rises and your next task still matters."
					containerStyle={styles.sectionBlock}
					headerStyle={styles.sectionAccordionHeader}
					contentStyle={styles.sectionAccordionContent}
					titleStyle={styles.sectionTitle}
					subtitleStyle={styles.sectionSub}
				>
					<View style={styles.remindersWrap}>
						{reminderApps.map((app) => {
							const visual = getAppBrandVisual(app.name)
							return (
								<View key={app.id} style={styles.reminderCard}>
									<View style={styles.reminderHeader}>
										<View style={[styles.reminderTag, { backgroundColor: visual.iconBackground }]}>
											<Ionicons
												name={app.icon as React.ComponentProps<typeof Ionicons>['name']}
												size={16}
												color={visual.iconColor}
											/>
											<Text style={styles.reminderTagText}>{app.name}</Text>
										</View>
										<Text style={styles.reminderUsage}>{formatDuration(app.todayUsageMinutes)}</Text>
									</View>
									<View style={styles.reminderMetaRow}>
										<View style={styles.personaBadge}>
											<Text style={styles.personaBadgeText}>{persona}</Text>
										</View>
										{app.focusDebtMinutes > 0 ? (
											<View style={styles.debtPill}>
												<Text style={styles.debtPillText}>Debt {formatDuration(app.focusDebtMinutes)}</Text>
											</View>
										) : null}
									</View>
									<Text style={styles.reminderBody}>
										{buildReminderText(persona, app, pendingTaskCount, firstPendingTask?.title)}
									</Text>
									<View style={styles.reminderActions}>
										<Pressable
											style={styles.reminderSecondary}
											onPress={() => logAppUsage(app.id, REMINDER_LOG_STEP_MINUTES)}
										>
											<Ionicons name="time-outline" size={18} color={brand.colors.ink} />
											<Text style={styles.reminderSecondaryText} numberOfLines={1}>Log +10m</Text>
										</Pressable>
										<Pressable style={styles.reminderPrimary} onPress={handleReminderPrimary}>
											<Ionicons name="flash" size={18} color={brand.colors.ink} />
											<Text style={styles.reminderPrimaryText} numberOfLines={1}>{reminderPrimaryLabel}</Text>
										</Pressable>
									</View>
								</View>
							)
						})}
					</View>
				</SectionAccordion>

				<SectionAccordion
					title="Focus Debt & Recovery"
					subtitle="Over-usage creates debt. Focus sessions and recovery credits help you earn control back."
					containerStyle={styles.sectionBlock}
					headerStyle={styles.sectionAccordionHeader}
					contentStyle={styles.sectionAccordionContent}
					titleStyle={styles.sectionTitle}
					subtitleStyle={styles.sectionSub}
				>
					<View style={styles.recoveryCard}>
						<View style={styles.recoveryTop}>
							<View>
								<Text style={styles.recoveryLabel}>Current debt</Text>
								<Text style={styles.recoveryValue}>{formatDuration(totalFocusDebtMinutes)}</Text>
							</View>
							<View style={styles.recoveryBadge}>
								<Ionicons name="shield-checkmark-outline" size={16} color={brand.colors.primary} />
								<Text style={styles.recoveryBadgeText}>{streakFreezeCredits} recovery credits</Text>
							</View>
						</View>
						<Text style={styles.recoveryBody}>
							Every minute above a limit becomes 2 minutes of focus debt. Completing focus time pays it down at half
							speed, so even a 25-minute comeback session makes progress.
						</Text>
						<View style={styles.recoveryActions}>
							<Pressable style={styles.recoveryPrimary} onPress={handleDeflectToTask}>
								<Ionicons name="timer-outline" size={18} color={brand.colors.ink} />
								<Text style={styles.recoveryPrimaryText} numberOfLines={1}>Start paydown session</Text>
							</Pressable>
							<Pressable style={styles.recoverySecondaryAction} onPress={handleUseRecovery}>
								<Ionicons name="refresh-circle-outline" size={18} color={brand.colors.ink} />
								<Text style={styles.recoverySecondaryActionText} numberOfLines={1}>Use Recovery Day</Text>
							</Pressable>
						</View>
					</View>
				</SectionAccordion>

				<SectionAccordion
					title="Website Shield"
					subtitle="Mirror your app blocking with the sites that usually hijack your attention on web."
					containerStyle={styles.sectionBlock}
					headerStyle={styles.sectionAccordionHeader}
					contentStyle={styles.sectionAccordionContent}
					titleStyle={styles.sectionTitle}
					subtitleStyle={styles.sectionSub}
				>
					<View style={styles.websiteWrap}>
						{websiteRules.map((rule) => (
							<View key={rule.id} style={[styles.websiteCard, !rule.blocked && styles.websiteCardMuted]}>
								<View style={styles.websiteCopy}>
									<Text style={styles.websiteTitle}>{rule.label}</Text>
									<Text style={styles.websiteDomain}>{rule.domain}</Text>
								</View>
								<Switch
									trackColor={{ false: '#d7e6df', true: brand.colors.primary }}
									thumbColor="#fff"
									value={rule.blocked}
									onValueChange={() => toggleWebsiteRule(rule.id)}
								/>
							</View>
						))}
					</View>
				</SectionAccordion>

				<SectionAccordion
					title="Distracting Apps"
					subtitle="Toggle anything that tends to pull you out of the flow."
					containerStyle={styles.sectionBlock}
					headerStyle={styles.sectionAccordionHeader}
					contentStyle={styles.sectionAccordionContent}
					titleStyle={styles.sectionTitle}
					subtitleStyle={styles.sectionSub}
				>
					<View style={styles.togglesWrap}>
						{appUsage.map((app) => {
							const visual = getAppBrandVisual(app.name)
							return (
								<View key={app.id} style={[styles.toggleCard, !app.locked && styles.toggleCardMuted]}>
									<View style={styles.toggleCardLeft}>
										<View style={styles.toggleIconWrap}>
											<Ionicons
												name={app.icon as React.ComponentProps<typeof Ionicons>['name']}
												size={20}
												color={visual.iconColor}
											/>
										</View>
										<View style={styles.toggleTextWrap}>
											<Text style={styles.toggleTitle}>{app.name}</Text>
											<Text style={styles.toggleBody}>
												{app.locked ? 'Blocked during focus sessions' : 'Allowed while working'}
											</Text>
										</View>
									</View>
									<Switch
										trackColor={{ false: '#d7e6df', true: brand.colors.primary }}
										thumbColor="#fff"
										value={app.locked}
										onValueChange={() => handleToggleLock(app.id, app.locked)}
									/>
								</View>
							)
						})}
					</View>
				</SectionAccordion>
			</ScrollView>
			<QuickAddFab
				bottomOffset={Platform.OS === 'android' ? 84 : 94}
				visible={isFabVisible}
			/>
			<EmergencyUnlockModal
				visible={showEmergencyModal}
				recoveryCredits={streakFreezeCredits}
				onClose={() => setShowEmergencyModal(false)}
				onUnlockConfirmed={() => {
					setNuclearMode(false)
				}}
			/>
		</SafeAreaView>
	)
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: '#e8f7f0' },
	scrollContent: { paddingHorizontal: ds(18), paddingTop: ds(10), paddingBottom: ds(112) },
	heroHeaderRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: ds(12)
	},
	heroCopy: { flex: 1 },
	heroHeader: {
		fontSize: ds(24),
		fontWeight: '900',
		color: '#111',
		letterSpacing: -0.4 * UI_SCALE,
		marginBottom: ds(6)
	},
	heroSub: { fontSize: ds(15), color: '#58736c', lineHeight: ds(21), marginBottom: ds(16) },

	mainCard: {
		backgroundColor: '#fff',
		borderRadius: ds(28),
		padding: ds(20),
		position: 'relative',
		overflow: 'hidden',
		marginBottom: ds(18),
		...shadows.soft
	},
	cardTopLeft: { width: '66%', marginBottom: ds(18) },
	cardTopTitle: { fontSize: ds(18), fontWeight: '900', color: '#111', marginBottom: ds(4) },
	cardTopSub: { fontSize: ds(14), color: '#5d7670', lineHeight: ds(20) },
	blockCircle: {
		position: 'absolute',
		top: ds(-28),
		right: ds(-42),
		width: ds(156),
		height: ds(156),
		borderRadius: ds(78),
		backgroundColor: '#d7ece5',
		justifyContent: 'center',
		alignItems: 'flex-start',
		paddingLeft: ds(30),
		paddingTop: ds(18)
	},
	blockCircleText: {
		fontSize: ds(12),
		fontWeight: '900',
		color: '#5d7670',
		letterSpacing: 1.5 * UI_SCALE,
		marginBottom: ds(12),
		marginLeft: ds(6)
	},
	emergencyPillBtn: {
		alignSelf: 'flex-start',
		flexDirection: 'row',
		alignItems: 'center',
		gap: ds(6),
		backgroundColor: '#fff1f0',
		borderWidth: 1,
		borderColor: 'rgba(231, 76, 60, 0.35)',
		paddingVertical: ds(6),
		paddingHorizontal: ds(12),
		borderRadius: ds(12),
		marginBottom: ds(14)
	},
	emergencyPillText: {
		fontSize: ds(12),
		fontWeight: '700',
		color: '#c0392b'
	},
	appList: { marginBottom: ds(14), gap: ds(10) },
	appRow: { flexDirection: 'row', alignItems: 'center' },
	appRowUnlocked: { opacity: 0.58 },
	appIconWrap: {
		width: ds(42),
		height: ds(42),
		borderRadius: 999,
		alignItems: 'center',
		justifyContent: 'center',
		marginRight: ds(10),
		backgroundColor: '#fff',
		borderWidth: 1,
		borderColor: '#dce9e3',
		overflow: 'hidden'
	},
	appCol: { flex: 1 },
	appRowHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: ds(4)
	},
	appName: { fontSize: ds(15), fontWeight: '800', color: '#111' },
	appUsage: { fontSize: ds(13), fontWeight: '800', color: '#5c736b' },
	appBarTrack: {
		height: ds(10),
		borderRadius: ds(6),
		width: '100%',
		justifyContent: 'center',
		paddingHorizontal: ds(3)
	},
	appBarFill: { height: ds(6), borderRadius: ds(8), minWidth: ds(8) },
	summaryChipsContainer: {
		flexDirection: 'row',
		gap: ds(6),
		marginBottom: ds(16),
		flexWrap: 'nowrap'
	},
	summaryChip: {
		flex: 1,
		minWidth: 0,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(5),
		backgroundColor: '#e5f5ee',
		paddingHorizontal: ds(8),
		paddingVertical: ds(8),
		borderRadius: ds(16)
	},
	summaryChipText: { flexShrink: 1, fontSize: ds(10.5), fontWeight: '800', color: '#111' },
	frictionEyebrow: {
		fontSize: ds(12),
		fontWeight: '800',
		color: '#627973',
		letterSpacing: 1.2 * UI_SCALE,
		marginBottom: ds(10)
	},
	frictionTabs: { flexDirection: 'row', gap: ds(8), marginBottom: ds(10) },
	frictionTab: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: ds(14),
		borderRadius: ds(18),
		backgroundColor: '#e2f2ec'
	},
	frictionTabActive: { backgroundColor: brand.colors.primary },
	frictionTabText: { fontSize: ds(14), fontWeight: '800', color: '#627973' },
	frictionTabTextActive: { color: '#111', fontWeight: '900' },
	frictionSub: { fontSize: ds(13), color: '#5c736b', lineHeight: ds(18) },
	debtBanner: {
		marginTop: ds(12),
		borderRadius: ds(20),
		backgroundColor: '#f1fbf7',
		borderWidth: 1,
		borderColor: '#d6e9e2',
		padding: ds(12),
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ds(12)
	},
	debtBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: ds(10), flex: 1 },
	debtBannerCopy: { flex: 1 },
	debtBannerTitle: { color: '#111', fontSize: ds(14), fontWeight: '900', marginBottom: ds(2) },
	debtBannerText: { color: '#5c736b', fontSize: ds(11), lineHeight: ds(16) },
	debtBannerButton: {
		borderRadius: ds(14),
		backgroundColor: brand.colors.primarySoft,
		borderWidth: 1,
		borderColor: '#d6e9e2',
		paddingHorizontal: ds(10),
		paddingVertical: ds(8)
	},
	debtBannerButtonText: { color: '#111', fontSize: ds(11), fontWeight: '900' },

	sectionBlock: { marginBottom: ds(14) },
	sectionAccordionHeader: { marginBottom: ds(8) },
	sectionAccordionContent: { marginTop: 0 },
	sectionTitle: {
		fontSize: ds(18),
		fontWeight: '800',
		color: '#111',
		marginBottom: ds(2),
		letterSpacing: -0.2 * UI_SCALE
	},
	sectionSub: { fontSize: ds(13), color: '#58736c', lineHeight: ds(18) },

	profileRow: { paddingBottom: ds(6), gap: ds(10), marginBottom: ds(14) },
	profileCard: {
		width: ds(194),
		borderRadius: ds(22),
		borderWidth: 1,
		borderColor: '#d6e9e2',
		backgroundColor: '#fff',
		padding: ds(14),
		...shadows.soft
	},
	profileCardActive: { backgroundColor: '#def6eb', borderColor: 'transparent' },
	profileName: { color: '#111', fontSize: ds(16), fontWeight: '900', marginBottom: ds(4) },
	profileNameActive: { color: '#111' },
	profileDescription: { color: '#5c736b', fontSize: ds(12), lineHeight: ds(17), marginBottom: ds(10) },
	profileDescriptionActive: { color: '#365b51' },
	profileMeta: { color: brand.colors.primary, fontSize: ds(11), fontWeight: '800' },
	profileMetaActive: { color: '#111' },

	limitsCard: {
		borderRadius: ds(28),
		borderWidth: 1,
		borderColor: '#d6e9e2',
		backgroundColor: '#fff',
		padding: ds(14),
		marginBottom: ds(16),
		...shadows.soft
	},
	limitRow: {
		borderBottomWidth: 1,
		borderBottomColor: 'rgba(34,44,66,0.08)',
		paddingBottom: ds(12),
		marginBottom: ds(12)
	},
	limitRowLast: { borderBottomWidth: 0, marginBottom: 0, paddingBottom: 0 },
	limitTop: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: ds(8),
		gap: ds(12)
	},
	limitLeft: { flexDirection: 'row', alignItems: 'center', gap: ds(10), flex: 1 },
	limitCopy: { flex: 1 },
	limitIconWrap: {
		width: ds(34),
		height: ds(34),
		borderRadius: 999,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#fff',
		borderWidth: 1,
		borderColor: '#dce9e3',
		overflow: 'hidden'
	},
	limitName: { color: '#111', fontSize: ds(16), fontWeight: '900' },
	limitRemaining: { color: '#56736a', fontSize: ds(11), fontWeight: '800', marginTop: ds(1) },
	limitRemainingAlert: { color: '#B94A6A' },
	limitActionsRow: { flexDirection: 'row', alignItems: 'center', gap: ds(8) },
	limitActionButton: {
		flex: 0.32,
		minWidth: 0,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(4),
		borderRadius: ds(16),
		backgroundColor: '#d7ece5',
		paddingVertical: ds(10),
		paddingHorizontal: ds(10)
	},
	limitActionText: { color: '#5c766f', fontSize: ds(12), fontWeight: '900' },
	limitValue: { flex: 1, color: '#111', fontSize: ds(15), fontWeight: '900', textAlign: 'center' },

	remindersWrap: { marginBottom: ds(14), gap: ds(10) },
	reminderCard: {
		borderRadius: ds(24),
		borderWidth: 1,
		borderColor: '#d6e9e2',
		backgroundColor: '#fff',
		padding: ds(14),
		...shadows.soft
	},
	reminderHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: ds(8),
		gap: ds(10)
	},
	reminderTag: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ds(8),
		borderRadius: 999,
		paddingHorizontal: ds(12),
		paddingVertical: ds(7)
	},
	reminderTagText: { color: '#111', fontSize: ds(14), fontWeight: '900' },
	reminderUsage: { color: '#5d766f', fontSize: ds(16), fontWeight: '900' },
	reminderMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: ds(8), marginBottom: ds(8) },
	personaBadge: {
		borderRadius: 999,
		backgroundColor: '#edf6f2',
		paddingHorizontal: ds(10),
		paddingVertical: ds(6)
	},
	personaBadgeText: { color: '#365b51', fontSize: ds(12), fontWeight: '900' },
	debtPill: {
		borderRadius: 999,
		backgroundColor: 'rgba(45,190,142,0.12)',
		paddingHorizontal: ds(10),
		paddingVertical: ds(6)
	},
	debtPillText: { color: brand.colors.primary, fontSize: ds(12), fontWeight: '900' },
	reminderBody: { color: '#5a736b', fontSize: ds(13), lineHeight: ds(19), marginBottom: ds(10) },
	reminderActions: { flexDirection: 'row', gap: ds(8) },
	reminderSecondary: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(8),
		borderRadius: ds(16),
		paddingVertical: ds(12),
		paddingHorizontal: ds(10),
		backgroundColor: '#d7ece5'
	},
	reminderSecondaryText: { flexShrink: 1, color: '#111', fontSize: ds(13), fontWeight: '900' },
	reminderPrimary: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(8),
		borderRadius: ds(16),
		paddingVertical: ds(12),
		paddingHorizontal: ds(10),
		backgroundColor: '#6ecfb0'
	},
	reminderPrimaryText: { flexShrink: 1, color: '#111', fontSize: ds(13), fontWeight: '900' },

	recoveryCard: {
		borderRadius: ds(24),
		borderWidth: 1,
		borderColor: '#d6e9e2',
		backgroundColor: '#fff',
		padding: ds(14),
		marginBottom: ds(16),
		...shadows.soft
	},
	recoveryTop: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		gap: ds(12),
		marginBottom: ds(8)
	},
	recoveryLabel: {
		color: '#5c736b',
		fontSize: ds(12),
		fontWeight: '800',
		textTransform: 'uppercase',
		letterSpacing: 1 * UI_SCALE
	},
	recoveryValue: { color: '#111', fontSize: ds(26), fontWeight: '900' },
	recoveryBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ds(6),
		borderRadius: 999,
		backgroundColor: '#eaf8f1',
		paddingHorizontal: ds(10),
		paddingVertical: ds(7)
	},
	recoveryBadgeText: { color: '#111', fontSize: ds(11), fontWeight: '900' },
	recoveryBody: { color: '#5a736b', fontSize: ds(13), lineHeight: ds(18), marginBottom: ds(12) },
	recoveryActions: { flexDirection: 'row', gap: ds(8), flexWrap: 'wrap' },
	recoveryPrimary: {
		flex: 1,
		minWidth: ds(150),
		borderRadius: ds(16),
		backgroundColor: brand.colors.primarySoft,
		borderWidth: 1,
		borderColor: '#d6e9e2',
		paddingVertical: ds(12),
		paddingHorizontal: ds(12),
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(8)
	},
	recoveryPrimaryText: { flexShrink: 1, color: '#111', fontSize: ds(13), fontWeight: '900' },
	recoverySecondaryAction: {
		flex: 1,
		minWidth: ds(150),
		borderRadius: ds(16),
		backgroundColor: '#fff',
		borderWidth: 1,
		borderColor: '#d6e9e2',
		paddingVertical: ds(12),
		paddingHorizontal: ds(12),
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(8)
	},
	recoverySecondaryActionText: { flexShrink: 1, color: '#111', fontSize: ds(13), fontWeight: '900' },

	websiteWrap: { gap: ds(8), marginBottom: ds(16) },
	websiteCard: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ds(12),
		borderRadius: ds(18),
		borderWidth: 1,
		borderColor: '#d6e9e2',
		backgroundColor: '#fff',
		padding: ds(12),
		...shadows.soft
	},
	websiteCardMuted: { opacity: 0.75 },
	websiteCopy: { flex: 1 },
	websiteTitle: { color: '#111', fontSize: ds(15), fontWeight: '900', marginBottom: ds(2) },
	websiteDomain: { color: '#5a736b', fontSize: ds(12), lineHeight: ds(16) },

	togglesWrap: { marginBottom: ds(16), gap: ds(8) },
	toggleCard: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ds(12),
		borderRadius: ds(20),
		borderWidth: 1,
		borderColor: '#d6e9e2',
		backgroundColor: '#fff',
		padding: ds(12),
		...shadows.soft
	},
	toggleCardMuted: { opacity: 0.8 },
	toggleCardLeft: { flexDirection: 'row', alignItems: 'center', gap: ds(10), flex: 1 },
	toggleIconWrap: {
		width: ds(48),
		height: ds(48),
		borderRadius: 999,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#fff',
		borderWidth: 1,
		borderColor: '#dce9e3',
		overflow: 'hidden'
	},
	toggleTextWrap: { flex: 1 },
	toggleTitle: { color: '#111', fontSize: ds(16), fontWeight: '900', marginBottom: ds(1) },
	toggleBody: { color: '#5a736b', fontSize: ds(13), lineHeight: ds(17) },

	breatheOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
	intentCard: {
		width: '100%',
		paddingHorizontal: ds(22),
		alignItems: 'center',
		zIndex: 10
	},
	intentIconWrap: {
		width: ds(78),
		height: ds(78),
		borderRadius: 999,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(255,255,255,0.72)',
		borderWidth: 1,
		borderColor: '#d7ece5',
		marginBottom: ds(14)
	},
	intentIconWrapWarning: {
		backgroundColor: 'rgba(255,255,255,0.82)'
	},
	intentEyebrow: {
		color: '#5c736b',
		fontSize: ds(12),
		fontWeight: '900',
		letterSpacing: 1.2 * UI_SCALE,
		marginBottom: ds(8)
	},
	intentTitle: {
		color: '#111',
		fontSize: ds(30),
		fontWeight: '900',
		textAlign: 'center',
		marginBottom: ds(10)
	},
	intentBody: {
		color: '#58736c',
		fontSize: ds(16),
		textAlign: 'center',
		lineHeight: ds(24),
		paddingHorizontal: ds(10),
		marginBottom: ds(18)
	},
	intentBreathPanel: {
		width: '100%',
		flexDirection: 'row',
		alignItems: 'center',
		gap: ds(14),
		paddingVertical: ds(14),
		paddingHorizontal: ds(14),
		borderRadius: ds(22),
		backgroundColor: 'rgba(255,255,255,0.72)',
		borderWidth: 1,
		borderColor: '#d7ece5',
		marginBottom: ds(18)
	},
	intentBreathOrb: {
		width: ds(56),
		height: ds(56),
		borderRadius: 999,
		backgroundColor: 'rgba(45,190,142,0.18)',
		borderWidth: 1,
		borderColor: 'rgba(45,190,142,0.24)'
	},
	intentBreathCopy: {
		flex: 1
	},
	intentBreathTitle: {
		color: '#111',
		fontSize: ds(13.5),
		fontWeight: '900',
		marginBottom: ds(4)
	},
	intentBreathSub: {
		color: '#58736c',
		fontSize: ds(12),
		lineHeight: ds(17)
	},
	intentMetricsRow: {
		width: '100%',
		flexDirection: 'row',
		gap: ds(8),
		marginBottom: ds(18)
	},
	intentMetric: {
		flex: 1,
		borderRadius: ds(18),
		backgroundColor: 'rgba(255,255,255,0.78)',
		borderWidth: 1,
		borderColor: '#d7ece5',
		paddingVertical: ds(12),
		paddingHorizontal: ds(8),
		alignItems: 'center'
	},
	intentMetricValue: {
		color: '#111',
		fontSize: ds(15),
		fontWeight: '900',
		marginBottom: ds(3),
		textAlign: 'center'
	},
	intentMetricLabel: {
		color: '#58736c',
		fontSize: ds(10.5),
		fontWeight: '800',
		textAlign: 'center'
	},
	breatheCircle: {
		width: ds(180),
		height: ds(180),
		borderRadius: ds(90),
		backgroundColor: 'rgba(45,190,142,0.15)',
		position: 'absolute'
	},
	breatheTitle: { color: '#111', fontSize: ds(32), fontWeight: '900', marginBottom: ds(10), zIndex: 10 },
	breatheSub: {
		color: '#58736c',
		fontSize: ds(16),
		textAlign: 'center',
		paddingHorizontal: ds(34),
		lineHeight: ds(24),
		marginBottom: ds(20),
		zIndex: 10
	},
	breatheCount: {
		color: brand.colors.primary,
		fontSize: ds(64),
		fontWeight: '900',
		marginTop: ds(10),
		marginBottom: ds(32),
		zIndex: 10
	},
	breatheActions: { width: '100%', alignItems: 'center', gap: ds(12), paddingHorizontal: ds(24), zIndex: 10 },
	deflectButton: {
		width: '100%',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(10),
		paddingVertical: ds(18),
		borderRadius: ds(18),
		backgroundColor: brand.colors.primary,
		...shadows.soft
	},
	deflectButtonText: { color: 'white', fontSize: ds(16), fontWeight: '800' },
	softActionButton: {
		width: '100%',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(10),
		paddingVertical: ds(16),
		borderRadius: ds(18),
		backgroundColor: '#fff',
		borderWidth: 1,
		borderColor: '#d7ece5'
	},
	softActionButtonText: { color: '#111', fontSize: ds(15), fontWeight: '800' },
	sosButton: {
		width: '100%',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ds(8),
		paddingVertical: ds(16),
		borderRadius: ds(18),
		backgroundColor: '#fff',
		borderWidth: 1,
		borderColor: '#d7ece5'
	},
	sosButtonText: { color: brand.colors.primary, fontSize: ds(14), fontWeight: '900' }
})
