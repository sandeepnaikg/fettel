import React from 'react'
import { Modal, View, Text, StyleSheet, ScrollView, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'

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
	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline}>
			<View style={styles.backdrop}>
				<View style={styles.card}>
					<View style={styles.headerRow}>
						<View style={styles.iconCircle}>
							<Ionicons name="shield-checkmark" size={28} color={brand.colors.primary} />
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
								<Ionicons name="layers-outline" size={18} color={brand.colors.primary} />
								<Text style={styles.itemTitle}>Display Over Other Apps (SYSTEM_ALERT_WINDOW)</Text>
							</View>
							<Text style={styles.itemBody}>
								Sage Mode uses this capability to render a protective Focus Shield barrier directly over blacklisted entertainment apps when they are launched during your active study sessions.
							</Text>
						</View>

						<View style={styles.itemBox}>
							<View style={styles.itemTop}>
								<Ionicons name="pie-chart-outline" size={18} color={brand.colors.primary} />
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
						<Ionicons name="checkmark-circle" size={18} color={brand.colors.ink} />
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

const styles = StyleSheet.create({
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
		backgroundColor: brand.colors.surface,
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
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	headerBadge: {
		fontSize: 10.5,
		fontWeight: '900',
		color: brand.colors.primary,
		letterSpacing: 0.6
	},
	title: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 6
	},
	subtitle: {
		fontSize: 13,
		lineHeight: 18,
		color: brand.colors.inkSoft,
		marginBottom: 16
	},
	scrollArea: {
		marginBottom: 16
	},
	itemBox: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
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
		color: brand.colors.ink,
		flex: 1
	},
	itemBody: {
		fontSize: 12,
		lineHeight: 18,
		color: brand.colors.inkSoft
	},
	acceptBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.primary,
		paddingVertical: 14,
		borderRadius: 16,
		marginBottom: 10
	},
	acceptBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	declineBtn: {
		alignItems: 'center',
		paddingVertical: 10
	},
	declineBtnText: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.inkSoft
	}
})

