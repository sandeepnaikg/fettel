import React, { useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { OnboardingBackground } from '@/components/onboarding-background'
import { OnboardingCloud } from '@/components/onboarding-cloud'

const MAX_SELECTIONS = 3

const TONE_CARDS = [
	{
		label: 'Focused',
		description: 'Protect deep work and keep your next step clear.',
		icon: 'compass-outline'
	},
	{
		label: 'Gentle',
		description: 'Move kindly and leave enough room to breathe today.',
		icon: 'flower-outline'
	},
	{
		label: 'Grounded',
		description: 'Stay rooted in what matters instead of rushing everywhere.',
		icon: 'leaf-outline'
	},
	{
		label: 'Brave',
		description: 'Face the task you have been avoiding with calm courage.',
		icon: 'flash-outline'
	},
	{
		label: 'Balanced',
		description: 'Make space for work, rest, and the people you love.',
		icon: 'aperture-outline'
	},
	{
		label: 'Reflective',
		description: 'Notice what helps and keep the lessons from each day.',
		icon: 'sparkles-outline'
	}
] as const

type ToneLabel = (typeof TONE_CARDS)[number]['label']

export default function ManifestationScreen() {
	const insets = useSafeAreaInsets()
	const { width, height } = useWindowDimensions()

	const compactLayout = height <= 860
	const tinyLayout = height <= 760
	const cloudSize = Math.min(width - 184, tinyLayout ? 104 : compactLayout ? 116 : 126)

	const [selectedTones, setSelectedTones] = useState<ToneLabel[]>([])
	const isComplete = selectedTones.length === MAX_SELECTIONS

	const handleSelect = (tone: ToneLabel) => {
		Haptics.selectionAsync()
		setSelectedTones((current) => {
			if (current.includes(tone)) {
				return current.filter((value) => value !== tone)
			}

			if (current.length >= MAX_SELECTIONS) {
				return current
			}

			return [...current, tone]
		})
	}

	const handleFinish = () => {
		if (!isComplete) return
		Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
		router.push('/pillars')
	}

	return (
		<View style={styles.root}>
			<OnboardingBackground />

			<View
				style={[
					styles.content,
					compactLayout && styles.contentCompact,
					tinyLayout && styles.contentTiny,
					{
						paddingTop: insets.top + 10,
						paddingBottom: Math.max(insets.bottom + 18, 24)
					}
				]}
			>
				<View style={styles.header}>
					<Pressable onPress={() => router.back()} style={styles.backButton}>
						<Ionicons name='arrow-back' size={24} color='#222222' />
					</Pressable>
				</View>

				<View
					style={[
						styles.heroSection,
						compactLayout && styles.heroSectionCompact,
						tinyLayout && styles.heroSectionTiny
					]}
				>
					<OnboardingCloud size={cloudSize} mood='smile' />
				</View>

				<View
					style={[
						styles.copySection,
						compactLayout && styles.copySectionCompact,
						tinyLayout && styles.copySectionTiny
					]}
				>
					<Text style={[styles.title, compactLayout && styles.titleCompact, tinyLayout && styles.titleTiny]}>
						Set the tone{'\n'}for your days ahead.
					</Text>
					<Text
						style={[
							styles.subtitle,
							compactLayout && styles.subtitleCompact,
							tinyLayout && styles.subtitleTiny
						]}
					>
						Choose 3 energies you want more of
					</Text>
					<Text style={[styles.helperText, tinyLayout && styles.helperTextTiny]}>
						{selectedTones.length}/{MAX_SELECTIONS} selected
					</Text>
				</View>

				<View style={[styles.grid, compactLayout && styles.gridCompact, tinyLayout && styles.gridTiny]}>
					{TONE_CARDS.map((tone) => {
						const isSelected = selectedTones.includes(tone.label)

						return (
							<Pressable
								key={tone.label}
								onPress={() => handleSelect(tone.label)}
								style={({ pressed }) => [
									styles.card,
									compactLayout && styles.cardCompact,
									tinyLayout && styles.cardTiny,
									isSelected && styles.cardSelected,
									pressed && styles.cardPressed
								]}
							>
								<View style={[styles.iconWrap, isSelected && styles.iconWrapSelected]}>
									<Ionicons name={tone.icon} size={tinyLayout ? 18 : 20} color='#3f514a' />
								</View>

								<Text style={[styles.cardTitle, tinyLayout && styles.cardTitleTiny]}>{tone.label}</Text>
								<Text
									style={[
										styles.cardDescription,
										compactLayout && styles.cardDescriptionCompact,
										tinyLayout && styles.cardDescriptionTiny
									]}
								>
									{tone.description}
								</Text>
							</Pressable>
						)
					})}
				</View>

				<View style={[styles.bottomActionWrap, compactLayout && styles.bottomActionWrapCompact]}>
					<Pressable
						style={[styles.continueButton, !isComplete && styles.continueButtonDisabled]}
						onPress={handleFinish}
						disabled={!isComplete}
					>
						<Text style={styles.continueButtonText}>Continue</Text>
					</Pressable>
				</View>
			</View>
		</View>
	)
}

const styles = createCompactStyles({
	root: {
		flex: 1,
		backgroundColor: '#eefaf5'
	},
	content: {
		flex: 1,
		paddingHorizontal: 22
	},
	contentCompact: {
		paddingHorizontal: 18
	},
	contentTiny: {
		paddingHorizontal: 16
	},
	header: {
		alignItems: 'flex-start'
	},
	backButton: {
		width: 52,
		height: 52,
		borderRadius: 26,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(255,255,255,0.52)',
		shadowColor: 'rgba(119, 187, 165, 0.22)',
		shadowOpacity: 1,
		shadowRadius: 24,
		shadowOffset: { width: 0, height: 10 },
		elevation: 4
	},
	heroSection: {
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6
	},
	heroSectionCompact: {
		marginTop: 4
	},
	heroSectionTiny: {
		marginTop: 2
	},
	copySection: {
		alignItems: 'center',
		marginTop: 8
	},
	copySectionCompact: {
		marginTop: 6
	},
	copySectionTiny: {
		marginTop: 4
	},
	title: {
		color: '#111111',
		textAlign: 'center',
		fontSize: 30,
		lineHeight: 34,
		letterSpacing: -0.8,
		fontFamily: Platform.select({ ios: 'Georgia', android: 'serif' }),
		fontWeight: '700'
	},
	titleCompact: {
		fontSize: 27,
		lineHeight: 31
	},
	titleTiny: {
		fontSize: 24,
		lineHeight: 27
	},
	subtitle: {
		marginTop: 8,
		color: '#444444',
		fontSize: 14,
		lineHeight: 19,
		textAlign: 'center'
	},
	subtitleCompact: {
		fontSize: 13,
		lineHeight: 18
	},
	subtitleTiny: {
		marginTop: 6,
		fontSize: 12,
		lineHeight: 17
	},
	helperText: {
		marginTop: 6,
		fontSize: 12,
		fontWeight: '700',
		color: '#4d7b6c'
	},
	helperTextTiny: {
		fontSize: 11
	},
	grid: {
		marginTop: 12,
		flexDirection: 'row',
		flexWrap: 'wrap',
		columnGap: 10,
		rowGap: 10
	},
	gridCompact: {
		marginTop: 10,
		columnGap: 8,
		rowGap: 8
	},
	gridTiny: {
		marginTop: 8
	},
	card: {
		width: '48.2%',
		minHeight: 126,
		borderRadius: 22,
		paddingHorizontal: 13,
		paddingTop: 12,
		paddingBottom: 11,
		backgroundColor: 'rgba(255,255,255,0.9)',
		borderWidth: 1,
		borderColor: 'rgba(106, 207, 168, 0.20)',
		shadowColor: 'rgba(119, 187, 165, 0.10)',
		shadowOpacity: 1,
		shadowRadius: 14,
		shadowOffset: { width: 0, height: 6 },
		elevation: 2
	},
	cardCompact: {
		minHeight: 118,
		paddingHorizontal: 12,
		paddingTop: 11,
		paddingBottom: 10
	},
	cardTiny: {
		minHeight: 110,
		borderRadius: 20,
		paddingHorizontal: 11,
		paddingTop: 10,
		paddingBottom: 9
	},
	cardPressed: {
		backgroundColor: 'rgba(239, 250, 245, 0.96)'
	},
	cardSelected: {
		backgroundColor: 'rgba(225, 247, 236, 0.98)',
		borderColor: 'rgba(73, 197, 143, 0.42)'
	},
	iconWrap: {
		width: 40,
		height: 40,
		borderRadius: 20,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(187, 239, 215, 0.7)',
		marginBottom: 10
	},
	iconWrapSelected: {
		backgroundColor: 'rgba(146, 231, 194, 0.76)'
	},
	cardTitle: {
		fontSize: 14,
		lineHeight: 18,
		fontWeight: '800',
		color: '#111111'
	},
	cardTitleTiny: {
		fontSize: 13,
		lineHeight: 16
	},
	cardDescription: {
		marginTop: 5,
		fontSize: 12,
		lineHeight: 16,
		color: '#4f5f58'
	},
	cardDescriptionCompact: {
		fontSize: 11,
		lineHeight: 15
	},
	cardDescriptionTiny: {
		marginTop: 4,
		fontSize: 10,
		lineHeight: 14
	},
	bottomActionWrap: {
		marginTop: 'auto',
		paddingTop: 12
	},
	bottomActionWrapCompact: {
		paddingTop: 10
	},
	continueButton: {
		backgroundColor: '#050505',
		borderRadius: 999,
		paddingVertical: 16,
		alignItems: 'center',
		justifyContent: 'center'
	},
	continueButtonDisabled: {
		opacity: 0.42
	},
	continueButtonText: {
		color: '#FFFFFF',
		fontSize: 17,
		fontWeight: '800',
		letterSpacing: -0.3
	}
})
