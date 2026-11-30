import React, { useContext, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { requestRecordingPermissionsAsync } from 'expo-audio'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows as onboardingShadows } from '@/constants/brand'
import { workspaceColors, workspaceShadows } from '@/constants/workspace-theme'
import { WorkspaceAppearance, WorkspaceBackdrop } from '@/components/workspace-appearance'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'
import { PermissionDisclosureModal } from '@/components/permission-disclosure-modal'

interface PermissionItem {
	key: 'notifications' | 'usageAccess' | 'overlay' | 'microphone'
	title: string
	subtitle: string
	reason: string
	icon: React.ComponentProps<typeof Ionicons>['name']
	critical: boolean
}

const PERMISSION_CONFIGS: PermissionItem[] = [
	{
		key: 'notifications',
		title: 'Notifications',
		subtitle: 'Session timers & streak reminders',
		reason: 'Alerts you precisely when Pomodoro blocks finish, break times expire, and keeps your daily streak intact.',
		icon: 'notifications-outline',
		critical: false
	},
	{
		key: 'usageAccess',
		title: 'Usage Access',
		subtitle: 'Distraction detection engine',
		reason: 'Allows Sage Mode to observe when time-wasting apps (Instagram, TikTok, YouTube) open so your daily limits can be enforced.',
		icon: 'pie-chart-outline',
		critical: true
	},
	{
		key: 'overlay',
		title: 'Display Over Other Apps',
		subtitle: 'Hardware Focus Shield curtain',
		reason: 'Draws the focus blockade curtain over prohibited apps when they are launched during active sessions, preventing relapse.',
		icon: 'layers-outline',
		critical: true
	},
	{
		key: 'microphone',
		title: 'Microphone & Audio',
		subtitle: 'Tara dictation and lesson recordings',
		reason: 'Records speech when you tap the microphone in Tara or Study Cards.',
		icon: 'mic-outline',
		critical: false
	}
]

export default function PermissionsScreen() {
	const workspace = useContext(WorkspaceAppearance)
	const colors = workspace ? workspaceColors : { ...brand.colors, onAction: brand.colors.ink }
	const styles = workspace ? darkStyles : lightStyles
	const { permissions, updatePermission } = useAppContext()
	const [disclosureVisible, setDisclosureVisible] = useState(false)
	const [pendingGrantAll, setPendingGrantAll] = useState(false)

	const allCriticalGranted = permissions.usageAccess && permissions.overlay

	const handleGrantAll = () => {
		setPendingGrantAll(true)
		setDisclosureVisible(true)
	}

	const handleAcceptDisclosure = () => {
		setDisclosureVisible(false)
		if (pendingGrantAll) {
			setPendingGrantAll(false)
			updatePermission('notifications', true)
			updatePermission('usageAccess', true)
			updatePermission('overlay', true)
			Alert.alert('Permissions Configured', 'All focus shield permissions have been granted.', [
				{ text: 'Enter Sage Mode', onPress: () => router.replace('/dashboard') }
			])
		} else {
			updatePermission('usageAccess', true)
			updatePermission('overlay', true)
		}
	}

	const handlePermissionToggle = (key: PermissionItem['key'], val: boolean) => {
		if (key === 'microphone' && val) {
			void requestRecordingPermissionsAsync().then((permission) => {
				updatePermission('microphone', permission.granted)
			}).catch(() => Alert.alert('Microphone', 'Microphone access is unavailable on this device.'))
			return
		}
		if (val && (key === 'usageAccess' || key === 'overlay')) {
			setPendingGrantAll(false)
			setDisclosureVisible(true)
		} else {
			updatePermission(key, val)
		}
	}

	const handleContinue = () => {
		if (!allCriticalGranted) {
			Alert.alert(
				'Shield Alert',
				'Usage Access and Overlay permissions are required for the Focus Shield to block apps in real time. You can still proceed, but app blocking will run in simulated mode.',
				[
					{ text: 'Configure Now', style: 'cancel' },
					{ text: 'Proceed Anyway', onPress: () => router.replace('/dashboard') }
				]
			)
			return
		}
		router.replace('/dashboard')
	}

	return (
		<SafeAreaView style={styles.container}>
			{workspace ? <WorkspaceBackdrop /> : <OnboardingBackground />}
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
				<Text style={styles.headerTitle}>{workspace ? 'Permissions' : 'Permissions Setup'}</Text>
				<Pressable onPress={() => workspace && router.canGoBack() ? router.back() : router.replace('/dashboard')} style={styles.skipBtn}>
					<Text style={styles.skipText}>{workspace ? 'Done' : 'Skip'}</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				<View style={styles.heroBox}>
					<View style={styles.heroIconCircle}>
						<Ionicons name="shield-checkmark" size={32} color={colors.primary} />
					</View>
					<Text style={styles.heroTitle}>Why Real App Blocking Needs This</Text>
					<Text style={styles.heroDesc}>
						Modern operating systems isolate apps in sandboxes. To protect your attention and physically block doomscrolling, Sage Mode requires these system permissions.
					</Text>
				</View>

				<Text style={styles.sectionHeader}>Required Capabilities</Text>

				{PERMISSION_CONFIGS.map((item) => {
					const isGranted = permissions[item.key]
					return (
						<View key={item.key} style={[styles.permCard, isGranted && styles.permCardGranted]}>
							<View style={styles.cardTopRow}>
								<View style={[styles.permIconWrap, isGranted && styles.permIconWrapGranted]}>
									<Ionicons
										name={item.icon}
										size={22}
										color={isGranted ? colors.primary : colors.inkSoft}
									/>
								</View>
								<View style={styles.permTextWrap}>
									<View style={styles.titleLine}>
										<Text style={styles.permTitle}>{item.title}</Text>
										{item.critical && (
											<View style={styles.criticalPill}>
												<Text style={styles.criticalPillText}>SHIELD CRITICAL</Text>
											</View>
										)}
									</View>
									<Text style={styles.permSub}>{item.subtitle}</Text>
								</View>
								<Switch
									value={isGranted}
									onValueChange={(val) => handlePermissionToggle(item.key, val)}
									trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
									thumbColor={colors.surface}
								/>
							</View>
							<View style={styles.reasonBox}>
								<Ionicons name="information-circle-outline" size={16} color={colors.inkSoft} />
								<Text style={styles.reasonText}>{item.reason}</Text>
							</View>
						</View>
					)
				})}

				{/* OEM Survival Setup Banner */}
				<Pressable style={styles.oemCard} onPress={() => router.push('/keep-alive')}>
					<View style={styles.oemIconCircle}>
						<Ionicons name="battery-charging-outline" size={20} color={colors.primary} />
					</View>
					<View style={styles.oemCopy}>
						<Text style={styles.oemTitle}>Background Survival Setup</Text>
						<Text style={styles.oemSub}>Stop Xiaomi, Samsung, Oppo & Vivo from killing timers</Text>
					</View>
					<Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
				</Pressable>

				<View style={styles.buttonStack}>
					<Pressable style={styles.grantAllBtn} onPress={handleGrantAll}>
						<Ionicons name="checkmark-done" size={20} color={colors.onAction} />
						<Text style={styles.grantAllBtnText}>Grant All Recommended</Text>
					</Pressable>

					<Pressable style={styles.continueBtn} onPress={handleContinue}>
						<Text style={styles.continueBtnText}>
							{allCriticalGranted ? 'Continue to App →' : 'Continue with Current Setup'}
						</Text>
					</Pressable>
				</View>
			</ScrollView>

			<PermissionDisclosureModal
				visible={disclosureVisible}
				onAccept={handleAcceptDisclosure}
				onDecline={() => setDisclosureVisible(false)}
			/>
		</SafeAreaView>
	)
}

const permissionStyles = (workspace: boolean) => {
	const colors = workspace ? workspaceColors : { ...brand.colors, onAction: brand.colors.ink }
	const shadows = workspace ? workspaceShadows : onboardingShadows
	return StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.canvas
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
		color: colors.ink
	},
	skipBtn: {
		paddingHorizontal: 8,
		paddingVertical: 4
	},
	skipText: {
		fontSize: 14,
		fontWeight: '700',
		color: colors.inkSoft
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 48
	},
	heroBox: {
		backgroundColor: colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 20,
		alignItems: 'center',
		marginBottom: 20,
		...shadows.soft
	},
	heroIconCircle: {
		width: 60,
		height: 60,
		borderRadius: 30,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12
	},
	heroTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: colors.ink,
		textAlign: 'center',
		marginBottom: 8
	},
	heroDesc: {
		fontSize: 13,
		lineHeight: 19,
		color: colors.inkSoft,
		textAlign: 'center'
	},
	sectionHeader: {
		fontSize: 13,
		fontWeight: '800',
		color: colors.inkSoft,
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 12,
		marginLeft: 4
	},
	permCard: {
		backgroundColor: colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 16,
		marginBottom: 14,
		...shadows.soft
	},
	permCardGranted: {
		borderColor: workspace ? colors.border : 'rgba(45, 190, 142, 0.35)',
		backgroundColor: workspace ? colors.surface : 'rgba(255, 255, 255, 0.95)'
	},
	cardTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		marginBottom: 12
	},
	permIconWrap: {
		width: 44,
		height: 44,
		borderRadius: 14,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	permIconWrapGranted: {
		backgroundColor: workspace ? colors.surfaceSoft : 'rgba(45, 190, 142, 0.15)'
	},
	permTextWrap: {
		flex: 1
	},
	titleLine: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		flexWrap: 'wrap'
	},
	permTitle: {
		fontSize: 16,
		fontWeight: '800',
		color: colors.ink
	},
	criticalPill: {
		backgroundColor: 'rgba(255, 143, 174, 0.2)',
		paddingHorizontal: 6,
		paddingVertical: 2,
		borderRadius: 6
	},
	criticalPillText: {
		fontSize: 9,
		fontWeight: '800',
		color: workspace ? colors.danger : '#d63031',
		letterSpacing: 0.5
	},
	permSub: {
		fontSize: 12,
		color: colors.inkSoft,
		marginTop: 2
	},
	reasonBox: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 8,
		backgroundColor: colors.canvas,
		borderRadius: 12,
		padding: 10,
		borderWidth: 1,
		borderColor: colors.border
	},
	reasonText: {
		flex: 1,
		fontSize: 12,
		lineHeight: 18,
		color: colors.inkSoft
	},
	buttonStack: {
		gap: 12,
		marginTop: 10
	},
	grantAllBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: colors.primary,
		paddingVertical: 16,
		borderRadius: 18,
		...shadows.soft
	},
	grantAllBtnText: {
		color: colors.onAction,
		fontSize: 15,
		fontWeight: '800'
	},
	continueBtn: {
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingVertical: 15,
		borderRadius: 18
	},
	continueBtnText: {
		color: colors.ink,
		fontSize: 14,
		fontWeight: '700'
	},
	oemCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 18,
		padding: 14,
		marginVertical: 4,
		...shadows.soft
	},
	oemIconCircle: {
		width: 38,
		height: 38,
		borderRadius: 12,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	oemCopy: {
		flex: 1
	},
	oemTitle: {
		fontSize: 13,
		fontWeight: '700',
		color: colors.ink
	},
	oemSub: {
		fontSize: 11,
		color: colors.inkSoft,
		marginTop: 2
	}
})
}

const lightStyles = permissionStyles(false)
const darkStyles = permissionStyles(true)
