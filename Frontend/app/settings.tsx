import { useRef, useState, type ComponentProps } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { HeaderNavButton } from '@/components/header-nav-button'
import { WorkspaceAppearance, WorkspaceBackdrop } from '@/components/workspace-appearance'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext, type PersonaType } from '@/context/AppContext'
import { useMarketContext } from '@/context/MarketContext'
import { setStoredOnboardingComplete } from '@/lib/onboarding-state'

type IconName = ComponentProps<typeof Ionicons>['name']
type SettingLinkItem = { label: string; icon: IconName; href: Href }
type DataAction = 'reset' | 'erase' | 'signout'

const guidance: { value: PersonaType; label: string; description: string; icon: IconName }[] = [
	{ value: 'Mom', label: 'Gentle guide', description: 'Warm reminders and steady support.', icon: 'heart-outline' },
	{ value: 'Drill Sergeant', label: 'High energy', description: 'Short, direct nudges to keep you moving.', icon: 'flash-outline' },
	{ value: 'Toxic Boss', label: 'Deadline mode', description: 'More urgency around your goals.', icon: 'briefcase-outline' },
	{ value: 'Stoic Sensei', label: 'Quiet focus', description: 'Minimal prompts and calm language.', icon: 'leaf-outline' }
]

const settingsGroups: { title: string; items: SettingLinkItem[] }[] = [
	{
		title: 'Study and wellbeing',
		items: [
			{ label: 'Weekly report', icon: 'bar-chart-outline', href: '/weekly-report' },
			{ label: 'Study library', icon: 'library-outline', href: '/study-library' },
			{ label: 'Focus packs', icon: 'albums-outline', href: '/content-library' },
			{ label: 'Mentor overview', icon: 'school-outline', href: '/mentor-dashboard' },
			{ label: 'Wellbeing and breathing', icon: 'heart-outline', href: '/wellbeing' },
			{ label: 'Sage Mode Pro', icon: 'sparkles-outline', href: '/paywall' },
			{ label: 'Refer a friend', icon: 'gift-outline', href: '/referral' }
		]
	},
	{
		title: 'App and support',
		items: [
			{ label: 'Permissions', icon: 'shield-checkmark-outline', href: { pathname: '/permissions', params: { from: 'settings' } } },
			{ label: 'Local backup', icon: 'download-outline', href: '/backup-sync' },
			{ label: 'Background reliability', icon: 'battery-charging-outline', href: '/keep-alive' },
			{ label: 'What’s new', icon: 'newspaper-outline', href: '/whats-new' },
			{ label: 'Help centre', icon: 'help-buoy-outline', href: '/help-center' },
			{ label: 'Privacy and terms', icon: 'document-text-outline', href: '/privacy-about' }
		]
	}
]

const confirmations: Record<DataAction, { label: string; title: string; description: string }> = {
	reset: { label: 'Reset streak', title: 'Reset focus streak?', description: 'Your consecutive focus day count will go back to zero.' },
	erase: { label: 'Erase local data', title: 'Erase data on this device?', description: 'This removes local notes, flashcards, tasks, focus history and Tara conversations, then signs you out. To request removal of an online account, contact support.' },
	signout: { label: 'Sign out', title: 'Sign out?', description: 'This clears your local session and returns you to the welcome screen.' }
}

function SettingRow({ label, icon, onPress, last, danger = false }: {
	label: string
	icon: IconName
	onPress: () => void
	last?: boolean
	danger?: boolean
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
		>
			<Ionicons name={icon} size={19} color={danger ? colors.danger : colors.primary} />
			<Text style={[styles.rowLabel, danger && styles.destructiveText]}>{label}</Text>
			<Ionicons name="chevron-forward" size={15} color={colors.inkSoft} />
		</Pressable>
	)
}

export default function SettingsScreen() {
	const { dataAction } = useLocalSearchParams<{ dataAction?: string }>()
	const { persona, setPersona, logout, globalShieldEnabled, setGlobalShieldEnabled, resetStreak, clearAllLocalData, showTutorial, userProfile, sessionHistory } = useAppContext()
	const { resetMarketState } = useMarketContext()
	const completedRevision = sessionHistory.some((entry) => entry.minutes > 0 && entry.sessions > 0)
	const [selectedAction, setSelectedAction] = useState<DataAction | null>(dataAction === 'erase' ? 'erase' : null)
	const [guidanceOpen, setGuidanceOpen] = useState(false)
	const [busy, setBusy] = useState(false)
	const [notice, setNotice] = useState('')
	const running = useRef(false)
	const currentGuide = guidance.find((item) => item.value === persona)

	const cancelAction = () => {
		if (!running.current) setSelectedAction(null)
	}

	const applyAction = async () => {
		if (!selectedAction || running.current) return
		running.current = true
		setBusy(true)
		setNotice('')
		try {
			if (selectedAction === 'reset') {
				await resetStreak()
				setNotice('Focus streak reset.')
			} else {
				if (selectedAction === 'erase') {
					await clearAllLocalData()
					await resetMarketState()
				} else {
					await logout()
				}
				await setStoredOnboardingComplete(false)
				router.dismissAll()
				router.replace('/')
			}
		} catch {
			setNotice('The change couldn’t be completed. Try again.')
		} finally {
			running.current = false
			setSelectedAction(null)
			setBusy(false)
		}
	}

	return (
		<WorkspaceAppearance.Provider value={true}>
			<SafeAreaView style={styles.screen}>
				<WorkspaceBackdrop />
				<ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
					<View style={styles.header}>
						<Text accessibilityRole="header" style={styles.title}>Settings</Text>
						<HeaderNavButton icon="close" fallbackHref="/dashboard" />
					</View>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Profile and account"
						onPress={() => router.push('/profile')}
						style={({ pressed }) => [styles.profile, pressed && styles.pressed]}
					>
						<View style={styles.profileIcon}>
							<Ionicons name="person-outline" size={22} color={colors.primary} />
						</View>
						<View style={styles.profileCopy}>
							<Text style={styles.profileName}>{userProfile.name || 'Sage Scholar'}</Text>
							<Text style={styles.secondaryText}>{userProfile.isGuest ? 'Guest profile' : 'Profile and account'}</Text>
						</View>
						<Ionicons name="chevron-forward" size={17} color={colors.inkSoft} />
					</Pressable>

					<View style={styles.section}>
						<Text accessibilityRole="header" style={styles.sectionTitle}>Appearance</Text>
						<View style={styles.profile}>
							<View style={styles.palettePreview} aria-hidden>
								<View style={styles.swatchDark} />
								<View style={styles.swatchGold} />
							</View>
							<View style={styles.profileCopy}>
								<Text style={styles.rowLabel}>Smoky taupe</Text>
								<Text style={styles.secondaryText}>Warm brown surfaces and cream lettering.</Text>
							</View>
						</View>
					</View>

					<View style={styles.section}>
						<Text accessibilityRole="header" style={styles.sectionTitle}>Focus preferences</Text>
						<View style={styles.group}>
							<View style={[styles.row, styles.divider]}>
								<Ionicons name="shield-outline" size={20} color={colors.primary} />
								<View style={styles.profileCopy}>
									<Text style={styles.rowLabel}>Focus Shield</Text>
									<Text style={styles.secondaryText}>Apply app blocking to all focus sessions.</Text>
								</View>
								<Switch
									accessibilityLabel="Apply Focus Shield to all sessions"
									value={globalShieldEnabled}
									onValueChange={setGlobalShieldEnabled}
									trackColor={{ false: colors.surfaceRaised, true: colors.primary }}
									thumbColor={globalShieldEnabled ? colors.onAction : colors.inkSoft}
								/>
							</View>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Guidance style"
								accessibilityState={{ expanded: guidanceOpen }}
								onPress={() => setGuidanceOpen((open) => !open)}
								style={styles.row}
							>
								<Ionicons name="chatbubble-ellipses-outline" size={19} color={colors.primary} />
								<View style={styles.profileCopy}>
									<Text style={styles.rowLabel}>Guidance style</Text>
									<Text style={styles.secondaryText}>{currentGuide?.label ?? 'Choose a guidance style'}</Text>
								</View>
								<Ionicons name={guidanceOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.inkSoft} />
							</Pressable>
							{guidanceOpen && guidance.map((guide) => (
								<Pressable
									key={guide.value}
									accessibilityRole="button"
									accessibilityLabel={guide.label}
									accessibilityState={{ selected: guide.value === persona }}
									onPress={() => setPersona(guide.value)}
									style={[styles.row, styles.guidanceRow, guide.value === persona && styles.selected]}
								>
									<Ionicons name={guide.icon} size={17} color={colors.primary} />
									<View style={styles.profileCopy}>
										<Text style={styles.rowLabel}>{guide.label}</Text>
										<Text style={styles.secondaryText}>{guide.description}</Text>
									</View>
									{guide.value === persona && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
								</Pressable>
							))}
						</View>
					</View>

					{settingsGroups.map((group) => {
						const items = group.items.filter((item) => item.href !== '/paywall' || completedRevision)
						return (
						<View key={group.title} style={styles.section}>
							<Text accessibilityRole="header" style={styles.sectionTitle}>{group.title}</Text>
							<View style={styles.group}>
								{items.map((item, index) => (
									<SettingRow
										key={item.label}
										label={item.label}
										icon={item.icon}
										last={index === items.length - 1 && group.title !== 'App and support'}
										onPress={() => router.push(item.href)}
									/>
								))}
								{group.title === 'App and support' && <SettingRow label="Replay app tour" icon="compass-outline" onPress={showTutorial} last />}
							</View>
						</View>
						)
					})}

					<View style={styles.section}>
						<Text accessibilityRole="header" style={styles.sectionTitle}>Data and account</Text>
						<View style={styles.group}>
							<SettingRow label="Reset focus streak" icon="flame-outline" onPress={() => setSelectedAction('reset')} />
							<SettingRow label="Erase local data" icon="trash-outline" onPress={() => setSelectedAction('erase')} danger />
							<SettingRow label="Sign out" icon="log-out-outline" onPress={() => setSelectedAction('signout')} danger last />
						</View>
						{notice ? <Text accessibilityLiveRegion="polite" style={styles.secondaryText}>{notice}</Text> : null}
					</View>
				</ScrollView>

				{selectedAction && (
					<Modal visible transparent animationType="fade" onRequestClose={cancelAction}>
						<View style={styles.backdrop}>
							<View style={styles.dialog} accessibilityViewIsModal>
								<Text accessibilityRole="header" style={styles.sectionTitle}>{confirmations[selectedAction].title}</Text>
								<Text style={styles.secondaryText}>{confirmations[selectedAction].description}</Text>
								<View style={styles.dialogActions}>
									<Pressable accessibilityRole="button" disabled={busy} onPress={cancelAction} style={styles.cancel}>
										<Text style={styles.rowLabel}>Cancel</Text>
									</Pressable>
									<Pressable accessibilityRole="button" disabled={busy} onPress={() => void applyAction()} style={styles.confirm}>
										<Text style={styles.confirmText}>{busy ? 'Working…' : confirmations[selectedAction].label}</Text>
									</Pressable>
								</View>
							</View>
						</View>
					</Modal>
				)}
			</SafeAreaView>
		</WorkspaceAppearance.Provider>
	)
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: colors.canvas },
	content: { ...workspaceContent, paddingBottom: 36, gap: 20 },
	header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
	title: { ...workspaceHeading, fontSize: 36, lineHeight: 43 },
	profile: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 19, padding: 13 },
	profileIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
	profileCopy: { flex: 1, minWidth: 0, gap: 4 },
	profileName: { color: colors.ink, fontSize: 17, fontWeight: '700' },
	secondaryText: { color: colors.inkSoft, fontSize: 13, lineHeight: 18 },
	section: { gap: 8 },
	sectionTitle: { ...workspaceHeading, fontSize: 23, lineHeight: 29 },
	group: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
	row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 11, minHeight: 49 },
	rowLabel: { flexShrink: 1, color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700' },
	divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
	pressed: { backgroundColor: colors.surfaceRaised },
	destructiveText: { color: colors.danger },
	palettePreview: { width: 52, height: 36, borderColor: colors.border, borderWidth: 1, backgroundColor: colors.surfaceRaised, borderRadius: 10, overflow: 'hidden', padding: 6, gap: 4 },
	swatchDark: { borderRadius: 3, height: 8, backgroundColor: colors.canvas },
	swatchGold: { borderRadius: 5, height: 7, width: 24, backgroundColor: colors.action },
	guidanceRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingLeft: 22 },
	selected: { backgroundColor: colors.primarySoft },
	backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(23,17,14,0.76)' },
	dialog: { width: '100%', maxWidth: 360, borderColor: colors.border, borderWidth: 1, borderRadius: 22, backgroundColor: colors.canvas, gap: 13, padding: 18 },
	dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
	cancel: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
	confirm: { minHeight: 44, justifyContent: 'center', borderRadius: 999, paddingHorizontal: 13, backgroundColor: colors.dangerSurface, borderColor: colors.danger, borderWidth: 1 },
	confirmText: { color: colors.danger, fontSize: 13, fontWeight: '700' }
})
