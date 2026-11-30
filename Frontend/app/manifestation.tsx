import React, { useState } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'

import { HeaderNavButton } from '@/components/header-nav-button'

const MAX_SELECTIONS = 3
const TONE_ROWS = [
	[
		{ label: 'Focused', description: 'Make room for deep work', icon: 'compass-outline', color: '#c2d8f5' },
		{ label: 'Gentle', description: 'Give yourself breathing room', icon: 'flower-outline', color: '#f4cbd8' }
	],
	[
		{ label: 'Grounded', description: 'Stay close to what matters', icon: 'leaf-outline', color: '#c0ebd0' },
		{ label: 'Brave', description: 'Face what feels difficult', icon: 'flash-outline', color: '#f8d0a2' }
	],
	[
		{ label: 'Balanced', description: 'Leave time for work and rest', icon: 'aperture-outline', color: '#c9e9e9' },
		{ label: 'Reflective', description: 'Notice what helps', icon: 'sparkles-outline', color: '#e2d3f9' }
	]
] as const

type ToneLabel = (typeof TONE_ROWS)[number][number]['label']

export default function ManifestationScreen() {
	const [selectedTones, setSelectedTones] = useState<ToneLabel[]>([])
	const selectedCount = selectedTones.length
	const isComplete = selectedCount === MAX_SELECTIONS

	const handleSelect = (tone: ToneLabel) => {
		void Haptics.selectionAsync().catch(() => {})
		setSelectedTones((current) => {
			if (current.includes(tone)) return current.filter((label) => label !== tone)
			if (current.length >= MAX_SELECTIONS) return current
			return [...current, tone]
		})
	}

	const handleFinish = () => {
		if (!isComplete) return
		void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
		router.push('/pillars')
	}

	return (
		<View style={styles.root}>
			<Image
				source={require('../assets/images/tone-landscape.jpg')}
				style={StyleSheet.absoluteFill}
				contentFit="cover"
				contentPosition={{ left: '50%', top: '39%' }}
				accessible={false}
				pointerEvents="none"
			/>
			<LinearGradient
				colors={['rgba(10,25,33,0.72)', 'rgba(10,25,33,0.25)', 'rgba(6,19,28,0.48)', 'rgba(6,19,28,0.55)']}
				locations={[0, 0.36, 0.67, 1]}
				style={StyleSheet.absoluteFill}
				pointerEvents="none"
			/>
			<StatusBar style="light" />

			<SafeAreaView style={styles.safeArea}>
				<ScrollView
					contentContainerStyle={styles.scrollContent}
					showsVerticalScrollIndicator={false}
					alwaysBounceVertical={false}
					overScrollMode="never"
				>
					<View style={styles.content}>
						<HeaderNavButton icon="arrow-back" fallbackHref="/contract" />
						<Text accessibilityRole="header" style={styles.title}>
							Set the tone for your days ahead.
						</Text>

						<View style={styles.choices}>
							<View style={styles.selectionHeader}>
								<Text style={styles.instruction}>Choose 3 tones</Text>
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
								{TONE_ROWS.map((row) => (
									<View key={row[0].label} style={styles.row}>
										{row.map(({ label, description, icon, color }) => {
											const selected = selectedTones.includes(label)
											const disabled = isComplete && !selected

											return (
												<Pressable
													key={label}
													accessibilityLabel={label}
													accessibilityHint={description}
													accessibilityRole="checkbox"
													accessibilityState={{ checked: selected, disabled }}
													aria-checked={selected}
													disabled={disabled}
													onPress={() => handleSelect(label)}
													style={({ pressed }) => [
														styles.tone,
														selected && styles.toneSelected,
														disabled && styles.toneDisabled,
														pressed && styles.pressed
													]}
												>
													<View style={styles.toneHeading}>
														<Ionicons name={icon} size={20} color={color} />
														<Text style={styles.toneLabel}>{label}</Text>
														{selected && <Ionicons name="checkmark" size={17} color="#ffe0b5" />}
													</View>
													<Text style={styles.toneDescription}>{description}</Text>
												</Pressable>
											)
										})}
									</View>
								))}
							</View>

							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Continue"
								accessibilityState={{ disabled: !isComplete }}
								style={({ pressed }) => [
									styles.continueButton,
									!isComplete && styles.continueDisabled,
									pressed && styles.pressed
								]}
								onPress={handleFinish}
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
		backgroundColor: '#142c35'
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
		maxWidth: 370,
		marginTop: 24,
		color: '#fff9ef',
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
		color: '#ffe0b5',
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
		backgroundColor: 'rgba(255,236,215,0.34)'
	},
	progressSegmentFilled: {
		backgroundColor: '#ffe0b5'
	},
	grid: {
		gap: 9
	},
	row: {
		flexDirection: 'row',
		gap: 9
	},
	tone: {
		flex: 1,
		minHeight: 76,
		paddingHorizontal: 11,
		paddingVertical: 10,
		gap: 5,
		borderWidth: 1,
		borderRadius: 14,
		borderColor: 'rgba(231,240,242,0.34)',
		backgroundColor: 'rgba(8,23,32,0.66)'
	},
	toneSelected: {
		borderColor: '#ffe0b5',
		backgroundColor: 'rgba(67,50,43,0.87)'
	},
	toneDisabled: {
		opacity: 0.72
	},
	pressed: {
		opacity: 0.82
	},
	toneHeading: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		minHeight: 24
	},
	toneLabel: {
		flex: 1,
		minWidth: 0,
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '700'
	},
	toneDescription: {
		color: '#e1eae9',
		fontSize: 12,
		lineHeight: 16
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
