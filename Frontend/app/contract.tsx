import React, { useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'

import { OnboardingBackground } from '@/components/onboarding-background'
import { OnboardingCloud } from '@/components/onboarding-cloud'

const MAX_SELECTIONS = 3

const EMOTIONS = [
	{
		label: 'Anxious',
		description: 'Start softer and lower the noise around you.',
		icon: 'rainy-outline'
	},
	{
		label: 'Happy',
		description: 'Use the good energy for something meaningful.',
		icon: 'sunny-outline'
	},
	{
		label: 'Upset',
		description: 'Take one steady step before reacting to the day.',
		icon: 'water-outline'
	},
	{
		label: 'Calm',
		description: 'Protect this quiet state and keep your pace gentle.',
		icon: 'leaf-outline'
	},
	{
		label: 'Stressed',
		description: 'Shrink the next move so it feels possible again.',
		icon: 'flash-outline'
	},
	{
		label: 'Excited',
		description: 'Channel the momentum into one clear next action.',
		icon: 'sparkles-outline'
	}
] as const

type EmotionLabel = (typeof EMOTIONS)[number]['label']

export default function ContractScreen() {
	const insets = useSafeAreaInsets()
	const { width, height } = useWindowDimensions()
	const [selectedEmotions, setSelectedEmotions] = useState<EmotionLabel[]>([])

	const compactLayout = height <= 860
	const tinyLayout = height <= 760
	const blobSize = Math.min(width - 184, tinyLayout ? 104 : compactLayout ? 116 : 126)
	const isComplete = selectedEmotions.length === MAX_SELECTIONS

	const handleSelect = (emotion: EmotionLabel) => {
		Haptics.selectionAsync()
		setSelectedEmotions((current) => {
			if (current.includes(emotion)) {
				return current.filter((value) => value !== emotion)
			}

			if (current.length >= MAX_SELECTIONS) {
				return current
			}

			return [...current, emotion]
		})
	}

	const handleContinue = () => {
		if (!isComplete) return
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
		router.push('/manifestation')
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
					<OnboardingCloud size={blobSize} mood='smile' />
				</View>

				<View
					style={[
						styles.copySection,
						compactLayout && styles.copySectionCompact,
						tinyLayout && styles.copySectionTiny
					]}
				>
					<Text style={[styles.title, compactLayout && styles.titleCompact, tinyLayout && styles.titleTiny]}>
						How are you{'\n'}feeling right now?
					</Text>
					<Text
						style={[
							styles.subtitle,
							compactLayout && styles.subtitleCompact,
							tinyLayout && styles.subtitleTiny
						]}
					>
						Choose 3 emotions that fit best
					</Text>
					<Text style={[styles.helperText, tinyLayout && styles.helperTextTiny]}>
						{selectedEmotions.length}/{MAX_SELECTIONS} selected
					</Text>
				</View>

				<View style={[styles.grid, compactLayout && styles.gridCompact, tinyLayout && styles.gridTiny]}>
					{EMOTIONS.map((emotion) => {
						const isSelected = selectedEmotions.includes(emotion.label)

						return (
							<Pressable
								key={emotion.label}
								onPress={() => handleSelect(emotion.label)}
								style={({ pressed }) => [
									styles.card,
									compactLayout && styles.cardCompact,
									tinyLayout && styles.cardTiny,
									isSelected && styles.cardSelected,
									pressed && styles.cardPressed
								]}
							>
								<View style={[styles.iconWrap, isSelected && styles.iconWrapSelected]}>
									<Ionicons name={emotion.icon} size={tinyLayout ? 18 : 20} color='#3f514a' />
								</View>

								<Text style={[styles.cardTitle, tinyLayout && styles.cardTitleTiny]}>{emotion.label}</Text>
								<Text
									style={[
										styles.cardDescription,
										compactLayout && styles.cardDescriptionCompact,
										tinyLayout && styles.cardDescriptionTiny
									]}
								>
									{emotion.description}
								</Text>
							</Pressable>
						)
					})}
				</View>

				<View style={[styles.bottomActionWrap, compactLayout && styles.bottomActionWrapCompact]}>
					<Pressable
						style={[styles.continueButton, !isComplete && styles.continueButtonDisabled]}
						onPress={handleContinue}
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
