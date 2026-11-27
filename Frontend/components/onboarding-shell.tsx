import React, { ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { brand, shadows } from '@/constants/brand'
import { createCompactStyles } from '@/constants/compact'

type OnboardingShellProps = {
	step: number
	total: number
	art: ReactNode
	children: ReactNode
	topActionLabel?: string
	onTopActionPress?: () => void
	onBackPress?: () => void
}

export function OnboardingShell({
	step,
	total,
	art,
	children,
	topActionLabel,
	onTopActionPress,
	onBackPress
}: OnboardingShellProps) {
	return (
		<View style={styles.container}>
			<View style={styles.backgroundOrbLeft} />
			<View style={styles.backgroundOrbRight} />

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
				keyboardShouldPersistTaps="handled"
			>
				<View style={styles.heroPanel}>
					<View style={styles.heroHeader}>
						<View style={styles.sideSlot}>
							{onBackPress ? (
								<Pressable onPress={onBackPress} style={styles.iconButton}>
									<Text style={styles.iconText}>{'<'}</Text>
								</Pressable>
							) : (
								<View style={styles.iconPlaceholder} />
							)}
						</View>

						<View style={styles.progressRow}>
							{Array.from({ length: total }).map((_, index) => (
								<View key={index} style={[styles.progressDot, index + 1 === step && styles.progressDotActive]} />
							))}
						</View>

						<View style={styles.sideSlot}>
							{topActionLabel && onTopActionPress ? (
								<Pressable onPress={onTopActionPress} style={styles.topAction}>
									<Text style={styles.topActionText}>{topActionLabel}</Text>
								</Pressable>
							) : (
								<View style={styles.iconPlaceholder} />
							)}
						</View>
					</View>

					<View style={styles.artWrap}>{art}</View>
				</View>

				<View style={styles.card}>{children}</View>
			</ScrollView>
		</View>
	)
}

const styles = createCompactStyles({
	container: {
		flex: 1,
		backgroundColor: brand.colors.canvas
	},
	scrollView: {
		flex: 1
	},
	scrollContent: {
		flexGrow: 1,
		paddingBottom: 24
	},
	backgroundOrbLeft: {
		position: 'absolute',
		top: 80,
		left: -40,
		width: 180,
		height: 180,
		borderRadius: 90,
		backgroundColor: brand.colors.skyTint,
		opacity: 0.7
	},
	backgroundOrbRight: {
		position: 'absolute',
		top: 40,
		right: -24,
		width: 170,
		height: 170,
		borderRadius: 85,
		backgroundColor: brand.colors.canvasGlow,
		opacity: 0.82
	},
	heroPanel: {
		minHeight: 340,
		paddingHorizontal: 24,
		paddingTop: 14,
		paddingBottom: 16
	},
	heroHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 22
	},
	sideSlot: {
		width: 82,
		alignItems: 'flex-start'
	},
	iconButton: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: brand.colors.surface,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	iconText: {
		color: brand.colors.ink,
		fontSize: 24,
		lineHeight: 24
	},
	iconPlaceholder: {
		width: 44,
		height: 44
	},
	topAction: {
		backgroundColor: 'rgba(255,255,255,0.78)',
		borderRadius: brand.radius.pill,
		paddingHorizontal: 16,
		paddingVertical: 10,
		...shadows.soft
	},
	topActionText: {
		color: brand.colors.ink,
		fontSize: 14,
		fontWeight: '700'
	},
	progressRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8
	},
	progressDot: {
		width: 8,
		height: 8,
		borderRadius: 8,
		backgroundColor: 'rgba(24,49,62,0.14)'
	},
	progressDotActive: {
		width: 28,
		backgroundColor: brand.colors.surface
	},
	artWrap: {
		minHeight: 250,
		justifyContent: 'center',
		alignItems: 'center'
	},
	card: {
		backgroundColor: brand.colors.surface,
		borderTopLeftRadius: brand.radius.panel,
		borderTopRightRadius: brand.radius.panel,
		paddingHorizontal: 28,
		paddingTop: 28,
		paddingBottom: 28,
		minHeight: 320,
		...shadows.card
	}
})
