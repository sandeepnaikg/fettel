import React, { useContext } from 'react'
import { Modal, View, Text, StyleSheet, ScrollView, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows as onboardingShadows } from '@/constants/brand'
import { workspaceColors, workspaceShadows } from '@/constants/workspace-theme'
import { WorkspaceAppearance } from '@/components/workspace-appearance'

interface PermissionDisclosureModalProps {
	visible: boolean
	onAccept: () => void
	onDecline: () => void
}

export function PermissionDisclosureModal({
	visible,
	onAccept,
	onDecline
}: PermissionDisclosureModalProps) {
	const workspace = useContext(WorkspaceAppearance)
	const colors = workspace ? workspaceColors : { ...brand.colors, onAction: brand.colors.ink }
	const styles = workspace ? darkStyles : lightStyles
	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline}>
			<View style={styles.backdrop}>
				<View style={styles.card}>
					<View style={styles.headerRow}>
						<View style={styles.iconCircle}>
							<Ionicons name="shield-checkmark" size={28} color={colors.primary} />
						</View>
						<Text style={styles.headerBadge}>GOOGLE PLAY POLICY DISCLOSURE</Text>
					</View>

					<Text style={styles.title}>Prominent Permission Disclosure</Text>
					<Text style={styles.subtitle}>
						Please review how Sage Mode uses Android system permissions to power the Focus Shield.
					</Text>

					<ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
						<View style={styles.itemBox}>
							<View style={styles.itemTop}>
								<Ionicons name="layers-outline" size={18} color={colors.primary} />
								<Text style={styles.itemTitle}>Display Over Other Apps (SYSTEM_ALERT_WINDOW)</Text>
							</View>
							<Text style={styles.itemBody}>
								Sage Mode uses this capability to render a protective Focus Shield barrier directly over blacklisted entertainment apps when they are launched during your active study sessions.
							</Text>
						</View>

						<View style={styles.itemBox}>
							<View style={styles.itemTop}>
								<Ionicons name="pie-chart-outline" size={18} color={colors.primary} />
								<Text style={styles.itemTitle}>Usage Stats & Distraction Detection</Text>
							</View>
							<Text style={styles.itemBody}>
								Sage Mode inspects foreground package identifiers (e.g., com.instagram.android) in real time to calculate your daily recreation quota and enforce Focus Debt rules.
							</Text>
						</View>

						<View style={[styles.itemBox, styles.privacyBox]}>
							<View style={styles.itemTop}>
								<Ionicons name="lock-closed" size={18} color="#27ae60" />
								<Text style={[styles.itemTitle, { color: '#27ae60' }]}>
									Strict Zero-Tracking Privacy Guarantee
								</Text>
							</View>
							<Text style={styles.itemBody}>
								• Sage Mode NEVER reads, stores, or transmits your chats, emails, banking information, or keystrokes.
								{'\n'}• We do not capture or record your screen.
								{'\n'}• All distraction detection executes 100% locally on your device.
							</Text>
						</View>
					</ScrollView>

					<Pressable style={styles.acceptBtn} onPress={onAccept}>
						<Ionicons name="checkmark-circle" size={18} color={colors.onAction} />
						<Text style={styles.acceptBtnText}>I Understand & Agree</Text>
					</Pressable>

					<Pressable style={styles.declineBtn} onPress={onDecline}>
						<Text style={styles.declineBtnText}>Decline (Run in Basic Timer Mode)</Text>
					</Pressable>
				</View>
			</View>
		</Modal>
	)
}

const permissionStyles = (workspace: boolean) => {
	const colors = workspace ? workspaceColors : { ...brand.colors, onAction: brand.colors.ink }
	const shadows = workspace ? workspaceShadows : onboardingShadows
	return StyleSheet.create({
	backdrop: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.7)',
		alignItems: 'center',
		justifyContent: 'center',
		padding: 20
	},
	card: {
		width: '100%',
		maxHeight: '85%',
		backgroundColor: colors.surface,
		borderRadius: 28,
		padding: 22,
		...shadows.card
	},
	headerRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		marginBottom: 10
	},
	iconCircle: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	headerBadge: {
		fontSize: 10.5,
		fontWeight: '900',
		color: colors.primary,
		letterSpacing: 0.6
	},
	title: {
		fontSize: 20,
		fontWeight: '900',
		color: colors.ink,
		marginBottom: 6
	},
	subtitle: {
		fontSize: 13,
		lineHeight: 18,
		color: colors.inkSoft,
		marginBottom: 16
	},
	scrollArea: {
		marginBottom: 16
	},
	itemBox: {
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 16,
		padding: 14,
		marginBottom: 10
	},
	privacyBox: {
		backgroundColor: 'rgba(39, 174, 96, 0.08)',
		borderColor: 'rgba(39, 174, 96, 0.3)'
	},
	itemTop: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 6
	},
	itemTitle: {
		fontSize: 13,
		fontWeight: '800',
		color: colors.ink,
		flex: 1
	},
	itemBody: {
		fontSize: 12,
		lineHeight: 18,
		color: colors.inkSoft
	},
	acceptBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: colors.primary,
		paddingVertical: 14,
		borderRadius: 16,
		marginBottom: 10
	},
	acceptBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.onAction
	},
	declineBtn: {
		alignItems: 'center',
		paddingVertical: 10
	},
	declineBtnText: {
		fontSize: 13,
		fontWeight: '700',
		color: colors.inkSoft
	}
})
}

const lightStyles = permissionStyles(false)
const darkStyles = permissionStyles(true)

