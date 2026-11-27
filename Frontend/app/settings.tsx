import React, { useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { View, Text, Pressable, ScrollView, Alert, Switch } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { brand, shadows } from '@/constants/brand'
import { setStoredOnboardingComplete } from '@/lib/onboarding-state'
import { useAppContext, PersonaType } from '../context/AppContext'
import { useMarketContext } from '@/context/MarketContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

const PERSONAS: {
	type: PersonaType
	title: string
	desc: string
	icon: React.ComponentProps<typeof Ionicons>['name']
}[] = [
	{ type: 'Mom', title: 'Gentle guide', desc: 'Warm reminders and steady support.', icon: 'heart-outline' },
	{
		type: 'Drill Sergeant',
		title: 'High energy',
		desc: 'Short, direct nudges that keep momentum moving.',
		icon: 'flash-outline'
	},
	{
		type: 'Toxic Boss',
		title: 'Deadline mode',
		desc: 'More urgency and tighter framing around outcomes.',
		icon: 'briefcase-outline'
	},
	{
		type: 'Stoic Sensei',
		title: 'Quiet focus',
		desc: 'Minimal prompts with calm, reflective language.',
		icon: 'leaf-outline'
	}
]

export default function SettingsScreen() {
	const {
		persona,
		setPersona,
		logout,
		daysConsecutive,
		globalShieldEnabled,
		setGlobalShieldEnabled,
		themeMode,
		setThemeMode,
		notificationSchedule,
		updateNotificationSchedule,
		resetStreak,
		clearAllLocalData,
		showTutorial,
		userProfile
	} = useAppContext()
	const { resetMarketState } = useMarketContext()

	const handleResetStreak = () => {
		Alert.alert('Reset Streak?', 'This will set your consecutive day count back to zero.', [
			{ text: 'Cancel', style: 'cancel' },
			{
				text: 'Reset Streak',
				style: 'destructive',
				onPress: async () => {
					await resetStreak()
					Alert.alert('Streak Reset', 'Your streak has been reset.')
				}
			}
		])
	}

	const handleClearData = () => {
		Alert.alert(
			'Clear All Local Data?',
			'This will purge local task caches, flashcards, and app statistics. It cannot be reversed.',
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Erase All',
					style: 'destructive',
					onPress: async () => {
						await Promise.all([clearAllLocalData(), resetMarketState()])
						await setStoredOnboardingComplete(false)
						router.dismissAll()
						router.replace('/')
					}
				}
			]
		)
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<View style={styles.titleWrap}>
					<Text style={styles.headerTitle}>Settings & Controls</Text>
					<Text style={styles.headerSubtitle}>Personalize focus style, shield rules, and app preferences.</Text>
				</View>
				<HeaderNavButton icon="close" fallbackHref="/(tabs)" />
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Top Profile Summary Card */}
				<Pressable style={styles.summaryCard} onPress={() => router.push('/profile')}>
					<View style={styles.summaryMark}>
						<Ionicons name="sparkles-outline" size={20} color={brand.colors.primary} />
					</View>
					<View style={styles.summaryCopy}>
						<Text style={styles.summaryTitle}>{userProfile.name || 'Sage Scholar'}</Text>
						<Text style={styles.summaryText}>
							{userProfile.examType} • {daysConsecutive}-day consistency run
						</Text>
					</View>
					<Ionicons name="chevron-forward" size={18} color={brand.colors.inkSoft} />
				</Pressable>

				{/* Account-Level Shield Rules */}
				<Text style={styles.sectionTitle}>Focus Shield Rules</Text>
				<Text style={styles.sectionSubtitle}>
					Configure global app blocking behavior across all study sessions.
				</Text>

				<View style={styles.cardBox}>
					<View style={styles.toggleRow}>
						<View style={styles.toggleInfo}>
							<Text style={styles.toggleLabel}>Apply Shield to All Sessions</Text>
							<Text style={styles.toggleSub}>
								When enabled, your blocked apps list is automatically active on every focus session without needing to toggle each time.
							</Text>
						</View>
						<Switch
							value={globalShieldEnabled}
							onValueChange={setGlobalShieldEnabled}
							trackColor={{ false: brand.colors.surfaceSoft, true: brand.colors.primary }}
							thumbColor={brand.colors.surface}
						/>
					</View>
				</View>

				{/* Theme Selector */}
				<Text style={[styles.sectionTitle, styles.sectionSpacing]}>Appearance & Theme</Text>
				<Text style={styles.sectionSubtitle}>Select between light, dark, or device system theme.</Text>
				<View style={styles.themeRow}>
					{(['light', 'dark', 'system'] as const).map((mode) => {
						const isSelected = themeMode === mode
						return (
							<Pressable
								key={mode}
								style={[styles.themePill, isSelected && styles.themePillActive]}
								onPress={() => setThemeMode(mode)}
							>
								<Ionicons
									name={
										mode === 'light'
											? 'sunny-outline'
											: mode === 'dark'
												? 'moon-outline'
												: 'phone-portrait-outline'
									}
									size={16}
									color={isSelected ? brand.colors.ink : brand.colors.inkSoft}
								/>
								<Text style={[styles.themePillText, isSelected && styles.themePillTextActive]}>
									{mode.charAt(0).toUpperCase() + mode.slice(1)}
								</Text>
							</Pressable>
						)
					})}
				</View>

				{/* Guidance style */}
				<Text style={[styles.sectionTitle, styles.sectionSpacing]}>Guidance Style</Text>
				<Text style={styles.sectionSubtitle}>Choose how the app speaks to you during focus and reflection.</Text>

				{PERSONAS.map((item) => {
					const isActive = persona === item.type
					return (
						<Pressable
							key={item.type}
							style={[styles.optionCard, isActive && styles.optionCardActive]}
							onPress={() => setPersona(item.type)}
						>
							<View style={[styles.optionIconWrap, isActive && styles.optionIconWrapActive]}>
								<Ionicons
									name={item.icon}
									size={22}
									color={isActive ? brand.colors.primary : brand.colors.inkSoft}
								/>
							</View>
							<View style={styles.optionCopy}>
								<Text style={styles.optionTitle}>{item.title}</Text>
								<Text style={styles.optionDesc}>{item.desc}</Text>
							</View>
							{isActive && <Ionicons name="checkmark-circle" size={22} color={brand.colors.primary} />}
						</Pressable>
					)
				})}

				{/* Features & Screens Directory */}
				<Text style={[styles.sectionTitle, styles.sectionSpacing]}>App Features & Hubs</Text>
				<View style={styles.linkCard}>
					<Pressable style={styles.linkRow} onPress={() => router.push('/profile')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="person-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Profile & Account Settings</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/permissions')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="shield-checkmark-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Permissions Setup Walkthrough</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/weekly-report')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="bar-chart-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Full Weekly Report & Heatmaps</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/wellbeing')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="heart-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Wellbeing & Box Breathing Hub</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/paywall')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="sparkles" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Sage Mode Pro & Plans</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/mentor-dashboard')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="school-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Mentor & Parent Overview</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/content-library')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="library-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Curated Study Plans & Acoustics</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/referral')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="gift-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Refer a Friend (Get 1 Month Free)</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/backup-sync')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="cloud-done-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Backup & Cloud Sync Status</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/keep-alive')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="battery-charging-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Keep Sage Mode Alive (OEM Autostart)</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/whats-new')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="newspaper-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>What’s New in v1.1.0</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/help-center')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="help-buoy-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Help Centre & Feature Requests</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>

					<Pressable style={styles.linkRow} onPress={() => router.push('/privacy-about')}>
						<View style={styles.linkIconRow}>
							<Ionicons name="document-text-outline" size={18} color={brand.colors.primary} />
							<Text style={styles.linkText}>Privacy Policy & Terms of Service</Text>
						</View>
						<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
					</Pressable>
				</View>

				{/* First-Run Tour Replay */}
				<Pressable style={styles.tourBtn} onPress={showTutorial}>
					<Ionicons name="compass-outline" size={20} color={brand.colors.ink} />
					<Text style={styles.tourBtnText}>Re-play Focus, Shield & Credit Tour</Text>
				</Pressable>

				{/* Data Controls & Emergency */}
				<Text style={[styles.sectionTitle, styles.sectionSpacing]}>Data & Reset Controls</Text>
				<View style={styles.dataControlsCard}>
					<Pressable style={styles.dataControlRow} onPress={handleResetStreak}>
						<Ionicons name="flame-outline" size={18} color="#e67e22" />
						<Text style={styles.dataControlText}>Reset Focus Streak</Text>
					</Pressable>

					<Pressable style={styles.dataControlRow} onPress={handleClearData}>
						<Ionicons name="trash-outline" size={18} color="#e74c3c" />
						<Text style={[styles.dataControlText, { color: '#e74c3c' }]}>Clear Local Data & Cache</Text>
					</Pressable>
				</View>

				{/* Sign Out */}
				<Pressable
					style={styles.resetButton}
					onPress={() => {
						Alert.alert(
							'Sign out?',
							'This will clear your local session and take you back to the entry page.',
							[
								{ text: 'Cancel', style: 'cancel' },
								{
									text: 'Sign out',
									style: 'destructive',
									onPress: async () => {
										await Promise.all([logout(), resetMarketState()])
										await setStoredOnboardingComplete(false)
										router.dismissAll()
										router.replace('/')
									}
								}
							]
						)
					}}
				>
					<Ionicons name="log-out-outline" size={20} color={brand.colors.ink} />
					<Text style={styles.resetText}>Sign out</Text>
				</Pressable>
			</ScrollView>
		</SafeAreaView>
	)
}

const styles = createCompactStyles({
	container: {
		flex: 1,
		backgroundColor: brand.colors.canvas
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		paddingHorizontal: 16,
		paddingTop: 12,
		marginBottom: 16
	},
	titleWrap: {
		flex: 1,
		paddingRight: 16
	},
	headerTitle: {
		color: brand.colors.ink,
		fontSize: 22,
		fontWeight: '900',
		marginBottom: 4
	},
	headerSubtitle: {
		color: brand.colors.inkSoft,
		fontSize: 14,
		lineHeight: 20
	},
	scrollContent: {
		paddingHorizontal: 16,
		paddingBottom: 48
	},
	summaryCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 14,
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		marginBottom: 20,
		...shadows.soft
	},
	summaryMark: {
		width: 50,
		height: 50,
		borderRadius: 25,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	summaryCopy: {
		flex: 1
	},
	summaryTitle: {
		color: brand.colors.ink,
		fontSize: 17,
		fontWeight: '800',
		marginBottom: 2
	},
	summaryText: {
		color: brand.colors.inkSoft,
		fontSize: 13
	},
	sectionTitle: {
		color: brand.colors.ink,
		fontSize: 18,
		fontWeight: '800',
		marginBottom: 4
	},
	sectionSubtitle: {
		color: brand.colors.inkSoft,
		fontSize: 13,
		lineHeight: 19,
		marginBottom: 12
	},
	sectionSpacing: {
		marginTop: 18
	},
	cardBox: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		marginBottom: 10,
		...shadows.soft
	},
	toggleRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 14
	},
	toggleInfo: {
		flex: 1
	},
	toggleLabel: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 3
	},
	toggleSub: {
		fontSize: 12,
		lineHeight: 18,
		color: brand.colors.inkSoft
	},
	themeRow: {
		flexDirection: 'row',
		gap: 10,
		marginBottom: 10
	},
	themePill: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 12,
		borderRadius: 14
	},
	themePillActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: brand.colors.primary
	},
	themePillText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	themePillTextActive: {
		color: brand.colors.ink,
		fontWeight: '800'
	},
	optionCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14,
		marginBottom: 10
	},
	optionCardActive: {
		borderColor: 'rgba(45,190,142,0.4)',
		backgroundColor: 'rgba(111,211,176,0.14)'
	},
	optionIconWrap: {
		width: 44,
		height: 44,
		borderRadius: 14,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	optionIconWrapActive: {
		backgroundColor: brand.colors.surface
	},
	optionCopy: {
		flex: 1
	},
	optionTitle: {
		color: brand.colors.ink,
		fontSize: 15,
		fontWeight: '700',
		marginBottom: 2
	},
	optionDesc: {
		color: brand.colors.inkSoft,
		fontSize: 12,
		lineHeight: 17
	},
	linkCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 16,
		marginBottom: 14,
		...shadows.soft
	},
	linkRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingVertical: 14,
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border
	},
	linkIconRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		flex: 1
	},
	linkText: {
		color: brand.colors.ink,
		fontSize: 14,
		fontWeight: '700'
	},
	tourBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.surfaceSoft,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 16,
		paddingVertical: 14,
		marginBottom: 14
	},
	tourBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	dataControlsCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 16,
		marginBottom: 16,
		...shadows.soft
	},
	dataControlRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingVertical: 14,
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border
	},
	dataControlText: {
		fontSize: 14,
		fontWeight: '700',
		color: brand.colors.ink
	},
	resetButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 16,
		marginBottom: 20
	},
	resetText: {
		color: brand.colors.ink,
		fontSize: 15,
		fontWeight: '700'
	}
})
