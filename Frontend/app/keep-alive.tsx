import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Linking, Alert, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'
import { scheduleNotification } from '@/lib/notifications'

type BrandKey = 'xiaomi' | 'samsung' | 'oppo' | 'vivo' | 'oneplus' | 'pixel'

interface BrandGuide {
	key: BrandKey
	name: string
	sub: string
	icon: string
	steps: { title: string; instruction: string }[]
}

const BRAND_GUIDES: BrandGuide[] = [
	{
		key: 'xiaomi',
		name: 'Xiaomi / POCO / Redmi',
		sub: 'MIUI / HyperOS',
		icon: 'hardware-chip-outline',
		steps: [
			{
				title: '1. Enable Autostart',
				instruction: 'Open Settings > Apps > Manage Apps > Sage Mode > Toggle "Autostart" ON.'
			},
			{
				title: '2. Turn Off Battery Saver',
				instruction: 'In Sage Mode App Info > Battery Saver > Choose "No restrictions".'
			},
			{
				title: '3. Lock in Recent Apps',
				instruction: 'Open App Switcher (swipe up and hold) > Long press Sage Mode > Tap the Padlock icon.'
			},
			{
				title: '4. Display Pop-Up in Background',
				instruction: 'App Info > Other Permissions > Allow "Display pop-up windows while running in the background".'
			}
		]
	},
	{
		key: 'samsung',
		name: 'Samsung Galaxy',
		sub: 'One UI',
		icon: 'phone-portrait-outline',
		steps: [
			{
				title: '1. Set Battery to Unrestricted',
				instruction: 'Settings > Apps > Sage Mode > Battery > Select "Unrestricted".'
			},
			{
				title: '2. Exclude from Sleeping Apps',
				instruction: 'Settings > Battery > Background usage limits > Never sleeping apps > Tap + and add Sage Mode.'
			},
			{
				title: '3. Lock in Recent Apps',
				instruction: 'Open Recent Apps > Tap Sage Mode icon above preview > Choose "Lock this app".'
			}
		]
	},
	{
		key: 'oppo',
		name: 'Oppo / Realme',
		sub: 'ColorOS / Realme UI',
		icon: 'shield-outline',
		steps: [
			{
				title: '1. Allow Auto-launch',
				instruction: 'Settings > Apps > Auto-launch > Toggle Sage Mode ON.'
			},
			{
				title: '2. Battery Background Activity',
				instruction: 'Settings > Battery > More battery settings > App battery management > Sage Mode > Allow background activity.'
			},
			{
				title: '3. Lock Recent Task',
				instruction: 'Open Multitasking view > Tap 2 dots/lines on Sage Mode card > Tap "Lock".'
			}
		]
	},
	{
		key: 'vivo',
		name: 'Vivo / iQOO',
		sub: 'Funtouch OS / OriginOS',
		icon: 'flash-outline',
		steps: [
			{
				title: '1. Background Power Consumption',
				instruction: 'Settings > Battery > Background power consumption management > Sage Mode > Allow high background power consumption.'
			},
			{
				title: '2. Autostart Manager',
				instruction: 'Settings > More settings > Applications > Autostart > Toggle Sage Mode ON.'
			},
			{
				title: '3. Lock in Task Bar',
				instruction: 'Swipe up to Recent Apps > Pull Sage Mode window down until lock symbol appears.'
			}
		]
	},
	{
		key: 'oneplus',
		name: 'OnePlus',
		sub: 'OxygenOS',
		icon: 'infinite-outline',
		steps: [
			{
				title: '1. Disable Battery Optimization',
				instruction: 'Settings > Battery > Battery optimization > Sage Mode > Select "Don’t optimize".'
			},
			{
				title: '2. Auto-launch Permissions',
				instruction: 'Settings > Apps > App management > Sage Mode > Auto-launch > Allow.'
			},
			{
				title: '3. Lock in Recents',
				instruction: 'Open Recent Apps > Tap 3 dots on top right of Sage Mode > Select "Lock".'
			}
		]
	},
	{
		key: 'pixel',
		name: 'Google Pixel / Motorola / Stock',
		sub: 'Stock Android',
		icon: 'logo-android',
		steps: [
			{
				title: '1. App Battery Usage',
				instruction: 'Settings > Apps > Sage Mode > App battery usage > Select "Unrestricted".'
			},
			{
				title: '2. Allow Background Data',
				instruction: 'Settings > Apps > Sage Mode > Mobile data & Wi-Fi > Enable "Background data".'
			},
			{
				title: '3. Alarms & Reminders',
				instruction: 'Settings > Apps > Special app access > Alarms & reminders > Ensure Sage Mode is Allowed.'
			}
		]
	}
]

export default function KeepAliveScreen() {
	const [activeBrand, setActiveBrand] = useState<BrandKey>('xiaomi')
	const [isTesting, setIsTesting] = useState(false)

	const guide = BRAND_GUIDES.find((g) => g.key === activeBrand) ?? BRAND_GUIDES[0]

	const handleOpenSystemSettings = async () => {
		try {
			await Linking.openSettings()
		} catch {
			Alert.alert('Settings', 'Please open system settings on your device and navigate to Apps > Sage Mode.')
		}
	}

	const handleTestAlarm = async () => {
		setIsTesting(true)
		try {
			await scheduleNotification({
				title: 'Sage Mode Background Engine Active ⚡',
				body: 'Success! Your device allows background timers to trigger accurately.',
				seconds: 8
			})
			Alert.alert(
				'Test Alert Scheduled',
				'A notification will arrive in 8 seconds. You can lock your phone screen now to test background survival.',
				[{ text: 'OK' }]
			)
		} catch (e) {
			Alert.alert('Notification Test', 'Please verify notifications are permitted in Settings.')
		} finally {
			setIsTesting(false)
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Keep Sage Mode Alive</Text>
				<View style={{ width: 42 }} />
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Why This Matters Hero */}
				<View style={styles.heroCard}>
					<View style={styles.heroTop}>
						<Ionicons name="battery-charging-outline" size={26} color={brand.colors.primary} />
						<Text style={styles.heroBadge}>OEM BATTERY SURVIVAL GUIDE</Text>
					</View>
					<Text style={styles.heroTitle}>Prevent Android From Killing Your Timers</Text>
					<Text style={styles.heroSub}>
						Aggressive battery savers on Xiaomi, Samsung, Oppo, and Vivo terminate background timers and miss study alarms unless granted autostart and unrestricted battery access.
					</Text>

					<Pressable style={styles.openSettingsBtn} onPress={handleOpenSystemSettings}>
						<Ionicons name="settings-outline" size={16} color={brand.colors.ink} />
						<Text style={styles.openSettingsBtnText}>Open Sage Mode App Settings</Text>
					</Pressable>
				</View>

				{/* Brand Selector Tabs */}
				<Text style={styles.sectionHeader}>Select Your Phone Brand</Text>
				<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.brandRow}>
					{BRAND_GUIDES.map((b) => {
						const isSelected = b.key === activeBrand
						return (
							<Pressable
								key={b.key}
								style={[styles.brandChip, isSelected && styles.brandChipActive]}
								onPress={() => setActiveBrand(b.key)}
							>
								<Text style={[styles.brandChipText, isSelected && styles.brandChipTextActive]}>
									{b.name.split(' ')[0]}
								</Text>
							</Pressable>
						)
					})}
				</ScrollView>

				{/* Guide Card for Selected Brand */}
				<View style={styles.guideCard}>
					<View style={styles.guideHeader}>
						<View>
							<Text style={styles.guideTitle}>{guide.name}</Text>
							<Text style={styles.guideSub}>{guide.sub} Configuration</Text>
						</View>
						<View style={styles.guideBadge}>
							<Text style={styles.guideBadgeText}>4 Min Setup</Text>
						</View>
					</View>

					<View style={styles.stepsList}>
						{guide.steps.map((st, index) => (
							<View key={index} style={styles.stepItem}>
								<View style={styles.stepNumWrap}>
									<Text style={styles.stepNum}>{index + 1}</Text>
								</View>
								<View style={styles.stepCopy}>
									<Text style={styles.stepTitle}>{st.title}</Text>
									<Text style={styles.stepInstruction}>{st.instruction}</Text>
								</View>
							</View>
						))}
					</View>
				</View>

				{/* 10-Second Diagnostic Test */}
				<View style={styles.testCard}>
					<View style={styles.testTop}>
						<Ionicons name="timer-outline" size={22} color={brand.colors.primary} />
						<Text style={styles.testTitle}>Verify Background Survival</Text>
					</View>
					<Text style={styles.testDesc}>
						Tap the button, lock your phone screen immediately, and wait 8 seconds. If you receive the notification with sound, your phone setup is solid!
					</Text>

					<Pressable style={styles.testBtn} onPress={handleTestAlarm} disabled={isTesting}>
						<Ionicons name="play" size={16} color={brand.colors.ink} />
						<Text style={styles.testBtnText}>{isTesting ? 'Scheduling...' : 'Run 8s Background Test'}</Text>
					</Pressable>
				</View>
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
		paddingBottom: 12
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 10,
		paddingBottom: 40
	},
	heroCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		marginBottom: 20,
		...shadows.soft
	},
	heroTop: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 10
	},
	heroBadge: {
		fontSize: 11,
		fontWeight: '900',
		color: brand.colors.primary,
		letterSpacing: 0.8
	},
	heroTitle: {
		fontSize: 19,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 8
	},
	heroSub: {
		fontSize: 13,
		lineHeight: 19,
		color: brand.colors.inkSoft,
		marginBottom: 16
	},
	openSettingsBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.primary,
		paddingVertical: 14,
		borderRadius: 16
	},
	openSettingsBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	sectionHeader: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 10
	},
	brandRow: {
		flexDirection: 'row',
		gap: 8,
		paddingBottom: 14
	},
	brandChip: {
		paddingHorizontal: 16,
		paddingVertical: 10,
		backgroundColor: brand.colors.surface,
		borderRadius: 14,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	brandChipActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: brand.colors.primary
	},
	brandChipText: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	brandChipTextActive: {
		color: brand.colors.ink,
		fontWeight: '800'
	},
	guideCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		marginBottom: 20,
		...shadows.soft
	},
	guideHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16,
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border,
		paddingBottom: 12
	},
	guideTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	guideSub: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	guideBadge: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 999
	},
	guideBadgeText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.primary
	},
	stepsList: {
		gap: 16
	},
	stepItem: {
		flexDirection: 'row',
		gap: 12
	},
	stepNumWrap: {
		width: 28,
		height: 28,
		borderRadius: 14,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 2
	},
	stepNum: {
		fontSize: 13,
		fontWeight: '900',
		color: brand.colors.primary
	},
	stepCopy: {
		flex: 1
	},
	stepTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 4
	},
	stepInstruction: {
		fontSize: 13,
		lineHeight: 18,
		color: brand.colors.inkSoft
	},
	testCard: {
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18
	},
	testTop: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 6
	},
	testTitle: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink
	},
	testDesc: {
		fontSize: 12,
		lineHeight: 18,
		color: brand.colors.inkSoft,
		marginBottom: 14
	},
	testBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 12,
		borderRadius: 14
	},
	testBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
