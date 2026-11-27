import React, { useState } from 'react'
import { Modal, View, Text, StyleSheet, Pressable, Dimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'

const { width } = Dimensions.get('window')

interface TutorialOverlayProps {
	visible: boolean
	onClose: () => void
}

const TUTORIAL_STEPS = [
	{
		step: 1,
		title: 'The Focus Engine',
		subtitle: 'Single-task flow powered by persona guidance',
		description:
			'Choose one high-impact task, set your timer (15, 25, or 45 mins), and let Sage Mode guide you. Whether gentle or disciplined, stay locked into momentum.',
		icon: 'timer-outline' as const,
		iconColor: '#2DBE8E',
		badge: 'STEP 1 OF 3'
	},
	{
		step: 2,
		title: 'The Focus Shield',
		subtitle: 'Hard blockade against digital friction',
		description:
			'When nuclear mode is active, your designated time-sink apps (Instagram, TikTok, YouTube) are placed behind a physical focus curtain. No endless feeds.',
		icon: 'shield-checkmark-outline' as const,
		iconColor: '#6EC3D9',
		badge: 'STEP 2 OF 3'
	},
	{
		step: 3,
		title: 'Recovery Credit System',
		subtitle: 'The secret sauce: earn your leisure',
		description:
			'Overusing apps generates "Focus Debt". You cannot simply dismiss the shield — you redeem recovery credits exclusively by completing focused study blocks!',
		icon: 'flash-outline' as const,
		iconColor: '#F4A261',
		badge: 'STEP 3 OF 3'
	}
]

export function TutorialOverlay({ visible, onClose }: TutorialOverlayProps) {
	const [currentStepIndex, setCurrentStepIndex] = useState(0)

	const current = TUTORIAL_STEPS[currentStepIndex]
	const isLast = currentStepIndex === TUTORIAL_STEPS.length - 1

	const handleNext = () => {
		if (isLast) {
			setCurrentStepIndex(0)
			onClose()
		} else {
			setCurrentStepIndex((prev) => prev + 1)
		}
	}

	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
			<View style={styles.backdrop}>
				<View style={styles.card}>
					<View style={styles.topRow}>
						<View style={styles.badgeWrap}>
							<Text style={styles.badgeText}>{current.badge}</Text>
						</View>
						<Pressable onPress={onClose} style={styles.closeBtn}>
							<Ionicons name="close" size={20} color={brand.colors.inkSoft} />
						</Pressable>
					</View>

					<View style={[styles.iconCircle, { backgroundColor: `${current.iconColor}18` }]}>
						<Ionicons name={current.icon} size={36} color={current.iconColor} />
					</View>

					<Text style={styles.title}>{current.title}</Text>
					<Text style={styles.subtitle}>{current.subtitle}</Text>
					<Text style={styles.description}>{current.description}</Text>

					<View style={styles.dotsRow}>
						{TUTORIAL_STEPS.map((_, idx) => (
							<View
								key={idx}
								style={[
									styles.dot,
									idx === currentStepIndex ? styles.dotActive : styles.dotInactive
								]}
							/>
						))}
					</View>

					<Pressable style={styles.ctaButton} onPress={handleNext}>
						<Text style={styles.ctaButtonText}>{isLast ? 'Got It! Let’s Study' : 'Next Principle →'}</Text>
					</Pressable>
				</View>
			</View>
		</Modal>
	)
}

const styles = StyleSheet.create({
	backdrop: {
		flex: 1,
		backgroundColor: 'rgba(10, 25, 20, 0.65)',
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 20
	},
	card: {
		width: '100%',
		maxWidth: 360,
		backgroundColor: brand.colors.surface,
		borderRadius: 28,
		padding: 24,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: brand.colors.border,
		...shadows.card
	},
	topRow: {
		width: '100%',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16
	},
	badgeWrap: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 12,
		paddingVertical: 5,
		borderRadius: 999
	},
	badgeText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.primary,
		letterSpacing: 1
	},
	closeBtn: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	iconCircle: {
		width: 76,
		height: 76,
		borderRadius: 38,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 16
	},
	title: {
		fontSize: 22,
		fontWeight: '900',
		color: brand.colors.ink,
		textAlign: 'center',
		marginBottom: 6
	},
	subtitle: {
		fontSize: 14,
		fontWeight: '700',
		color: brand.colors.primary,
		textAlign: 'center',
		marginBottom: 14
	},
	description: {
		fontSize: 14,
		lineHeight: 22,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		marginBottom: 24
	},
	dotsRow: {
		flexDirection: 'row',
		gap: 6,
		marginBottom: 20
	},
	dot: {
		height: 6,
		borderRadius: 3
	},
	dotActive: {
		width: 22,
		backgroundColor: brand.colors.primary
	},
	dotInactive: {
		width: 6,
		backgroundColor: brand.colors.border
	},
	ctaButton: {
		width: '100%',
		backgroundColor: brand.colors.primary,
		paddingVertical: 16,
		borderRadius: 999,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	ctaButtonText: {
		color: brand.colors.ink,
		fontSize: 15,
		fontWeight: '800'
	}
})
