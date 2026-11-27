import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Modal } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function AccountabilityScreen() {
	const { partners, invitePartner, acceptPartner, nudgePartner } = useAppContext()

	const [isInviting, setIsInviting] = useState(false)
	const [inviteInput, setInviteInput] = useState('')

	const activePartners = partners.filter((p) => !p.isPending)
	const pendingPartners = partners.filter((p) => p.isPending)

	const totalSharedMinutes = activePartners.reduce((sum, p) => sum + p.sharedMinutesToday, 0)
	const sharedHours = (totalSharedMinutes / 60).toFixed(1)

	const handleSendInvite = () => {
		if (!inviteInput.trim()) return
		invitePartner(inviteInput.trim())
		setInviteInput('')
		setIsInviting(false)
		Alert.alert('Invitation Sent', 'Your study partner will appear once they enter your link.')
	}

	const handleNudge = (id: string, name: string) => {
		nudgePartner(id)
		Alert.alert('Nudge Sent ⚡', `You nudged ${name} to stay locked in focus!`)
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Accountability Partners</Text>
				<Pressable style={styles.addBtn} onPress={() => setIsInviting(true)}>
					<Ionicons name="person-add" size={18} color={brand.colors.ink} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Partner Code Share Hero */}
				<View style={styles.inviteHeroCard}>
					<View style={styles.heroTop}>
						<Ionicons name="people-circle-outline" size={28} color={brand.colors.primary} />
						<Text style={styles.heroTitle}>Your Study Code</Text>
					</View>
					<Text style={styles.heroCode}>SAGE-8842-FOCUS</Text>
					<Text style={styles.heroDesc}>
						Study buddies with matching codes can view each other’s live focus status, verify completed Pomodoros, and hold each other accountable against app relapses.
					</Text>
					<Pressable
						style={styles.shareCodeBtn}
						onPress={() => {
							Alert.alert('Code Copied', 'Your study invite code SAGE-8842-FOCUS is ready to share.')
						}}
					>
						<Ionicons name="copy-outline" size={16} color={brand.colors.ink} />
						<Text style={styles.shareCodeBtnText}>Copy & Invite Friend</Text>
					</Pressable>
				</View>

				{/* Shared Progress Metrics */}
				<View style={styles.metricCard}>
					<View style={styles.metricItem}>
						<Text style={styles.metricNumber}>{activePartners.length}</Text>
						<Text style={styles.metricLabel}>Active Partners</Text>
					</View>
					<View style={styles.metricDivider} />
					<View style={styles.metricItem}>
						<Text style={styles.metricNumber}>{sharedHours}h</Text>
						<Text style={styles.metricLabel}>Shared Today</Text>
					</View>
				</View>

				{/* Pending Partner Requests */}
				{pendingPartners.length > 0 && (
					<View style={styles.pendingSection}>
						<Text style={styles.sectionHeading}>Pending Requests ({pendingPartners.length})</Text>
						{pendingPartners.map((p) => (
							<View key={p.id} style={styles.pendingCard}>
								<View style={styles.partnerAvatarCircle}>
									<Text style={styles.partnerAvatarInitials}>{p.name.slice(0, 2)}</Text>
								</View>
								<View style={styles.pendingInfo}>
									<Text style={styles.pendingName}>{p.name}</Text>
									<Text style={styles.pendingSub}>Sent you a study partner invite</Text>
								</View>
								<Pressable style={styles.acceptBtn} onPress={() => acceptPartner(p.id)}>
									<Text style={styles.acceptBtnText}>Accept</Text>
								</Pressable>
							</View>
						))}
					</View>
				)}

				{/* Active Partners List */}
				<Text style={styles.sectionHeading}>Active Partners ({activePartners.length})</Text>

				{activePartners.map((partner) => {
					const isFocusing = partner.status === 'focusing'
					return (
						<View key={partner.id} style={styles.partnerCard}>
							<View style={styles.partnerTopRow}>
								<View style={styles.partnerAvatarCircle}>
									<Text style={styles.partnerAvatarInitials}>{partner.name.slice(0, 2)}</Text>
									{isFocusing && <View style={styles.liveFocusPulse} />}
								</View>
								<View style={styles.partnerMainInfo}>
									<Text style={styles.partnerName}>{partner.name}</Text>
									<View style={styles.statusRow}>
										<View
											style={[
												styles.statusDot,
												isFocusing ? styles.statusDotFocusing : styles.statusDotOnline
											]}
										/>
										<Text style={styles.statusText}>
											{isFocusing ? 'Focusing Now' : 'Online & Ready'}
										</Text>
									</View>
								</View>
								<Pressable
									style={styles.nudgeBtn}
									onPress={() => handleNudge(partner.id, partner.name)}
								>
									<Ionicons name="flash" size={14} color={brand.colors.ink} />
									<Text style={styles.nudgeBtnText}>Nudge</Text>
								</Pressable>
							</View>

							<View style={styles.currentTaskCard}>
								<Ionicons name="book-outline" size={14} color={brand.colors.primary} />
								<Text style={styles.currentTaskText} numberOfLines={1}>
									{partner.currentTask}
								</Text>
							</View>

							<View style={styles.partnerStatsRow}>
								<Text style={styles.partnerStatText}>🔥 {partner.streak}d streak</Text>
								<Text style={styles.partnerStatText}>
									⏱️ {Math.round(partner.sharedMinutesToday)}m focused today
								</Text>
							</View>
						</View>
					)
				})}
			</ScrollView>

			{/* Invite Partner Modal */}
			{isInviting && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setIsInviting(false)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>Add Study Partner</Text>
								<Pressable onPress={() => setIsInviting(false)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={brand.colors.ink} />
								</Pressable>
							</View>
							<Text style={styles.modalLabel}>Enter Partner’s Sage Code or Name</Text>
							<TextInput
								style={styles.modalInput}
								placeholder="e.g. SAGE-4921 or Jordan Hayes"
								placeholderTextColor={brand.colors.inkSoft}
								value={inviteInput}
								onChangeText={setInviteInput}
								autoFocus
							/>
							<Pressable style={styles.sendInviteBtn} onPress={handleSendInvite}>
								<Text style={styles.sendInviteBtnText}>Send Partnership Request</Text>
							</Pressable>
						</View>
					</View>
				</Modal>
			)}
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
	addBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	inviteHeroCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		alignItems: 'center',
		...shadows.soft
	},
	heroTop: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 6
	},
	heroTitle: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink
	},
	heroCode: {
		fontSize: 22,
		fontWeight: '900',
		color: brand.colors.primary,
		letterSpacing: 2,
		marginVertical: 6
	},
	heroDesc: {
		fontSize: 12,
		lineHeight: 18,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		marginBottom: 16
	},
	shareCodeBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 18,
		paddingVertical: 12,
		borderRadius: 14,
		...shadows.soft
	},
	shareCodeBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	metricCard: {
		flexDirection: 'row',
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	metricItem: {
		flex: 1,
		alignItems: 'center'
	},
	metricNumber: {
		fontSize: 24,
		fontWeight: '900',
		color: brand.colors.ink
	},
	metricLabel: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		fontWeight: '700',
		marginTop: 2
	},
	metricDivider: {
		width: 1,
		height: '100%',
		backgroundColor: brand.colors.border
	},
	sectionHeading: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginTop: 6
	},
	pendingSection: {
		gap: 8
	},
	pendingCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		backgroundColor: brand.colors.surface,
		borderRadius: 18,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14,
		...shadows.soft
	},
	partnerAvatarCircle: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		position: 'relative'
	},
	partnerAvatarInitials: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.primary
	},
	liveFocusPulse: {
		position: 'absolute',
		bottom: 0,
		right: 0,
		width: 12,
		height: 12,
		borderRadius: 6,
		backgroundColor: brand.colors.primary,
		borderWidth: 2,
		borderColor: brand.colors.surface
	},
	pendingInfo: {
		flex: 1
	},
	pendingName: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	pendingSub: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	acceptBtn: {
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 14,
		paddingVertical: 8,
		borderRadius: 10
	},
	acceptBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	partnerCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	partnerTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		marginBottom: 10
	},
	partnerMainInfo: {
		flex: 1
	},
	partnerName: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	statusRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		marginTop: 2
	},
	statusDot: {
		width: 6,
		height: 6,
		borderRadius: 3
	},
	statusDotFocusing: {
		backgroundColor: brand.colors.primary
	},
	statusDotOnline: {
		backgroundColor: '#6EC3D9'
	},
	statusText: {
		fontSize: 11,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	nudgeBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 12
	},
	nudgeBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	currentTaskCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: brand.colors.canvas,
		borderRadius: 12,
		padding: 10,
		borderWidth: 1,
		borderColor: brand.colors.border,
		marginBottom: 10
	},
	currentTaskText: {
		fontSize: 12,
		color: brand.colors.ink,
		fontWeight: '600',
		flex: 1
	},
	partnerStatsRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		borderTopWidth: 1,
		borderTopColor: brand.colors.border,
		paddingTop: 8
	},
	partnerStatText: {
		fontSize: 11,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(10,25,20,0.6)',
		justifyContent: 'flex-end'
	},
	modalCard: {
		backgroundColor: brand.colors.surface,
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		padding: 24,
		...shadows.card
	},
	modalHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16
	},
	modalHeaderTitle: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink
	},
	closeBtn: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	modalLabel: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft,
		marginBottom: 8
	},
	modalInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: brand.colors.ink,
		marginBottom: 16
	},
	sendInviteBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		justifyContent: 'center'
	},
	sendInviteBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
