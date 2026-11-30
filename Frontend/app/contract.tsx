import React, { useState } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'

import { HeaderNavButton } from '@/components/header-nav-button'

const MAX_SELECTIONS = 3
const EMOTION_ROWS = [
	[
		{ label: 'Anxious', icon: 'rainy-outline', tint: '#d2dcfa', ink: '#354673' },
		{ label: 'Happy', icon: 'sunny-outline', tint: '#fae6b5', ink: '#674910' }
	],
	[
		{ label: 'Upset', icon: 'water-outline', tint: '#f2d7e2', ink: '#723d57' },
		{ label: 'Calm', icon: 'leaf-outline', tint: '#cef0db', ink: '#245849' }
	],
	[
		{ label: 'Stressed', icon: 'flash-outline', tint: '#f5d8be', ink: '#784720' },
		{ label: 'Excited', icon: 'sparkles-outline', tint: '#e7d8fa', ink: '#56397c' }
	]
] as const

type EmotionLabel = (typeof EMOTION_ROWS)[number][number]['label']

export default function ContractScreen() {
	const [selectedEmotions, setSelectedEmotions] = useState<EmotionLabel[]>([])
	const selectedCount = selectedEmotions.length
	const isComplete = selectedCount === MAX_SELECTIONS

	const handleSelect = (emotion: EmotionLabel) => {
		void Haptics.selectionAsync().catch(() => {})
		setSelectedEmotions((current) => {
			if (current.includes(emotion)) return current.filter((label) => label !== emotion)
			if (current.length >= MAX_SELECTIONS) return current
			return [...current, emotion]
		})
	}

	const handleContinue = () => {
		if (!isComplete) return
		void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
		router.push('/manifestation')
	}

	return (
		<View style={styles.root}>
			<Image
				source={require('../assets/images/journey-landscape.jpg')}
				style={StyleSheet.absoluteFill}
				contentFit="cover"
				contentPosition={{ left: '50%', top: '39%' }}
				accessible={false}
				pointerEvents="none"
			/>
			<LinearGradient
				colors={['rgba(231,239,239,0.58)', 'rgba(231,239,239,0.15)', 'rgba(10,25,32,0.46)', 'rgba(10,25,32,0.58)']}
				locations={[0, 0.29, 0.56, 1]}
				style={StyleSheet.absoluteFill}
				pointerEvents="none"
			/>
			<SafeAreaView style={styles.safeArea}>
				<ScrollView
					contentContainerStyle={styles.scrollContent}
					showsVerticalScrollIndicator={false}
					alwaysBounceVertical={false}
					overScrollMode="never"
				>
					<View style={styles.content}>
						<HeaderNavButton icon="arrow-back" fallbackHref="/" />
						<Text accessibilityRole="header" style={styles.title}>
							How are you feeling right now?
						</Text>

						<View style={styles.choices}>
							<View style={styles.selectionHeader}>
								<Text style={styles.instruction}>Choose 3 emotions that fit best</Text>
								<Text accessibilityLiveRegion="polite" style={styles.selectionCount}>
									{selectedCount}/{MAX_SELECTIONS} selected
								</Text>
							</View>
							<View
								style={styles.progress}
								accessibilityElementsHidden
								importantForAccessibility="no-hide-descendants"
							>
								{Array.from({ length: MAX_SELECTIONS }, (_, index) => (
									<View
										key={index}
										style={[styles.progressSegment, index < selectedCount && styles.progressSegmentFilled]}
									/>
								))}
							</View>

							<View style={styles.grid}>
								{EMOTION_ROWS.map((row) => (
									<View key={row[0].label} style={styles.row}>
										{row.map(({ label, icon, tint, ink }) => {
											const selected = selectedEmotions.includes(label)
											const disabled = isComplete && !selected

											return (
												<Pressable
													key={label}
													accessibilityLabel={label}
													accessibilityRole="checkbox"
													accessibilityState={{ checked: selected, disabled }}
													aria-checked={selected}
													disabled={disabled}
													onPress={() => handleSelect(label)}
													style={({ pressed }) => [
														styles.emotion,
														selected && styles.emotionSelected,
														disabled && styles.emotionDisabled,
														pressed && styles.pressed
													]}
												>
													<View style={[styles.emotionIcon, { backgroundColor: tint }]}>
														<Ionicons name={icon} size={19} color={ink} />
													</View>
													<Text style={styles.emotionLabel}>{label}</Text>
													{selected && <Ionicons name="checkmark" size={17} color="#bcf4dc" />}
												</Pressable>
											)
										})}
									</View>
								))}
							</View>

							<Pressable
								accessibilityRole="button"
								accessibilityState={{ disabled: !isComplete }}
								style={({ pressed }) => [
									styles.continueButton,
									!isComplete && styles.continueDisabled,
									pressed && styles.pressed
								]}
								onPress={handleContinue}
								disabled={!isComplete}
							>
								<Text style={styles.continueText}>Continue</Text>
								<Ionicons name="arrow-forward" size={19} color="#ffffff" />
							</Pressable>
						</View>
					</View>
				</ScrollView>
			</SafeAreaView>
		</View>
	)
}

const styles = StyleSheet.create({
	root: {
		flex: 1,
		backgroundColor: '#182d36'
	},
	safeArea: {
		flex: 1
	},
	scrollContent: {
		flexGrow: 1,
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 10,
		paddingBottom: 24
	},
	content: {
		flexGrow: 1,
		width: '100%',
		maxWidth: 480
	},
	title: {
		maxWidth: 390,
		marginTop: 24,
		color: '#16282d',
		fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }),
		fontSize: 42,
		lineHeight: 46,
		letterSpacing: -0.9
	},
	choices: {
		marginTop: 'auto',
		paddingTop: 40
	},
	selectionHeader: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
		marginBottom: 10
	},
	instruction: {
		color: '#ffffff',
		fontSize: 15,
		fontWeight: '700'
	},
	selectionCount: {
		color: '#d0e9e3',
		fontSize: 13,
		fontWeight: '600'
	},
	progress: {
		flexDirection: 'row',
		gap: 5,
		marginBottom: 15
	},
	progressSegment: {
		flex: 1,
		height: 3,
		borderRadius: 999,
		backgroundColor: 'rgba(238,250,245,0.35)'
	},
	progressSegmentFilled: {
		backgroundColor: '#bcf4dc'
	},
	grid: {
		gap: 9
	},
	row: {
		flexDirection: 'row',
		gap: 9
	},
	emotion: {
		flex: 1,
		minHeight: 55,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingHorizontal: 10,
		paddingVertical: 8,
		borderWidth: 1,
		borderRadius: 14,
		borderColor: 'rgba(222,240,241,0.34)',
		backgroundColor: 'rgba(12,31,38,0.65)'
	},
	emotionSelected: {
		borderColor: '#a5eacb',
		backgroundColor: 'rgba(31,77,68,0.85)'
	},
	emotionDisabled: {
		opacity: 0.72
	},
	pressed: {
		opacity: 0.82
	},
	emotionIcon: {
		width: 32,
		height: 32,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 11
	},
	emotionLabel: {
		flex: 1,
		minWidth: 0,
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '700'
	},
	continueButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 9,
		minHeight: 54,
		marginTop: 16,
		paddingVertical: 12,
		paddingHorizontal: 16,
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.2)',
		borderRadius: 999,
		backgroundColor: '#0f0f0f'
	},
	continueDisabled: {
		opacity: 0.55
	},
	continueText: {
		color: '#ffffff',
		fontSize: 16,
		fontWeight: '800'
	}
})
