import React, { useState, useEffect, useRef } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Animated, Alert, Linking } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

type BreathPhase = 'Inhale' | 'Hold' | 'Exhale' | 'Rest'

export default function WellbeingScreen() {
	const { wellbeing, toggleWindDownItem, logBreathingSession, setSleepTarget } = useAppContext()

	// Breathing Engine
	const [isBreathingActive, setIsBreathingActive] = useState(false)
	const [breathPhase, setBreathPhase] = useState<BreathPhase>('Inhale')
	const [breathSeconds, setBreathSeconds] = useState(4)
	const circleScale = useRef(new Animated.Value(1)).current
	const breathTimer = useRef<ReturnType<typeof setInterval> | null>(null)

	useEffect(() => {
		if (isBreathingActive) {
			let currentPhaseIdx = 0
			const phases: BreathPhase[] = ['Inhale', 'Hold', 'Exhale', 'Rest']

			const runCycle = () => {
				const current = phases[currentPhaseIdx % 4]
				setBreathPhase(current)

				if (current === 'Inhale') {
					Animated.timing(circleScale, {
						toValue: 1.45,
						duration: 4000,
						useNativeDriver: true
					}).start()
				} else if (current === 'Exhale') {
					Animated.timing(circleScale, {
						toValue: 1,
						duration: 4000,
						useNativeDriver: true
					}).start()
				}

				currentPhaseIdx++
			}

			runCycle()
			breathTimer.current = setInterval(runCycle, 4000)
		} else {
			if (breathTimer.current) clearInterval(breathTimer.current)
			circleScale.setValue(1)
		}

		return () => {
			if (breathTimer.current) clearInterval(breathTimer.current)
		}
	}, [isBreathingActive, circleScale])

	const toggleBreathing = () => {
		if (!isBreathingActive) {
			setIsBreathingActive(true)
		} else {
			setIsBreathingActive(false)
			logBreathingSession(3)
			Alert.alert('Session Completed', '3 minutes of Box Breathing logged. Cortisol reduced.')
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Wellbeing & Calm Hub</Text>
				<View style={{ width: 42 }} />
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Medical Disclaimer Banner */}
				<View style={styles.disclaimerBanner}>
					<Ionicons name="information-circle-outline" size={18} color="#92400e" />
					<View style={styles.disclaimerCopy}>
						<Text style={styles.disclaimerTitle}>Not Medical or Clinical Advice</Text>
						<Text style={styles.disclaimerBody}>
							Sage Mode offers wellness routines, breathing paces, and habit tracking for productivity. It is not a licensed healthcare provider and does not diagnose or treat medical conditions. If you are in acute distress, please reach out to professional services below.
						</Text>
					</View>
				</View>

				{/* Box Breathing Interactive Widget */}
				<View style={styles.breathingCard}>
					<View style={styles.breathingTop}>
						<Text style={styles.breathingCardTitle}>Box Breathing (4-4-4-4)</Text>
						<View style={styles.calmPill}>
							<Text style={styles.calmPillText}>Vagus Nerve Calming</Text>
						</View>
					</View>

					<View style={styles.breathingCircleContainer}>
						<Animated.View
							style={[
								styles.breathingAnimatedCircle,
								{
									transform: [{ scale: circleScale }]
								}
							]}
						>
							<Text style={styles.phaseText}>{isBreathingActive ? breathPhase : 'Ready'}</Text>
							<Text style={styles.secText}>{isBreathingActive ? '4s rhythm' : 'Tap Start'}</Text>
						</Animated.View>
					</View>

					<Pressable
						style={[styles.breathingControlBtn, isBreathingActive && styles.breathingControlBtnActive]}
						onPress={toggleBreathing}
					>
						<Ionicons
							name={isBreathingActive ? 'stop' : 'play'}
							size={18}
							color={brand.colors.ink}
						/>
						<Text style={styles.breathingControlBtnText}>
							{isBreathingActive ? 'Finish Exercise' : 'Start 4-Min Breathing'}
						</Text>
					</Pressable>
				</View>

				{/* Sleep Schedule Tracker */}
				<View style={styles.card}>
					<View style={styles.cardHeader}>
						<Ionicons name="moon-outline" size={20} color={brand.colors.primary} />
						<Text style={styles.cardTitle}>Sleep & Recovery Window</Text>
					</View>

					<View style={styles.sleepStatsRow}>
						<View style={styles.sleepBox}>
							<Text style={styles.sleepNumber}>{wellbeing.sleepTargetHours}h</Text>
							<Text style={styles.sleepLabel}>OPTIMAL TARGET</Text>
						</View>
						<View style={styles.sleepDivider} />
						<View style={styles.sleepBox}>
							<Text style={styles.sleepNumber}>{wellbeing.actualSleepHours}h</Text>
							<Text style={styles.sleepLabel}>LAST NIGHT SLEEP</Text>
						</View>
					</View>

					<Text style={styles.sleepRecommendation}>
						Recommended bedtime tonight: 10:30 PM to maintain a 7.5-hour sleep cycle before your 06:00 AM wake schedule.
					</Text>
				</View>

				{/* Wind-Down Bedtime Routine Checklist */}
				<View style={styles.card}>
					<View style={styles.cardHeader}>
						<Ionicons name="bed-outline" size={20} color={brand.colors.primary} />
						<Text style={styles.cardTitle}>Evening Wind-Down Checklist</Text>
					</View>
					<Text style={styles.cardDesc}>
						Complete these micro-steps 30 minutes before sleep to reduce cognitive arousal:
					</Text>

					<View style={styles.routineList}>
						{wellbeing.windDownRoutine.map((item) => (
							<Pressable
								key={item.id}
								style={styles.routineRow}
								onPress={() => toggleWindDownItem(item.id)}
							>
								<Ionicons
									name={item.done ? 'checkmark-circle' : 'ellipse-outline'}
									size={20}
									color={item.done ? brand.colors.primary : brand.colors.inkSoft}
								/>
								<Text style={[styles.routineText, item.done && styles.routineTextDone]}>
									{item.title}
								</Text>
							</Pressable>
						))}
					</View>
				</View>

				{/* SOS Resources */}
				<View style={styles.sosCard}>
					<View style={styles.cardHeader}>
						<Ionicons name="medkit-outline" size={20} color="#e74c3c" />
						<Text style={[styles.cardTitle, { color: '#e74c3c' }]}>SOS Student Emergency Protocol</Text>
					</View>
					<Text style={styles.sosBody}>
						If you feel acute exam anxiety, academic burnout, or emotional distress, you do not have to carry everything alone. Reach out directly to trusted, free confidential counselors 24/7.
					</Text>

					<View style={styles.sosButtonsList}>
						<Pressable
							style={styles.sosButton}
							onPress={() =>
								Alert.alert(
									'5-4-3-2-1 Sensory Grounding',
									'• 5 things you can SEE around you\n• 4 things you can physically TOUCH\n• 3 things you can HEAR\n• 2 things you can SMELL\n• 1 positive thing you can TASTE or whisper to yourself\n\nTake a slow, deep breath. You are safe.'
								)
							}
						>
							<Ionicons name="finger-print-outline" size={18} color={brand.colors.ink} />
							<View style={styles.sosButtonCopy}>
								<Text style={styles.sosButtonText}>5-4-3-2-1 Grounding Technique</Text>
								<Text style={styles.sosButtonSub}>De-escalate panic & sensory overwhelm</Text>
							</View>
						</Pressable>

						{/* Tele-MANAS (India) */}
						<Pressable
							style={[styles.sosButton, styles.sosHighlightBtn]}
							onPress={() => {
								Alert.alert('Connect to Tele-MANAS', 'Call free national mental health helpline 14416 (Govt of India)?', [
									{ text: 'Cancel', style: 'cancel' },
									{ text: 'Call 14416', onPress: () => Linking.openURL('tel:14416').catch(() => {}) }
								])
							}}
						>
							<Ionicons name="call" size={18} color="#e74c3c" />
							<View style={styles.sosButtonCopy}>
								<Text style={[styles.sosButtonText, { color: '#c0392b' }]}>Tele-MANAS: Call 14416 (India 24/7)</Text>
								<Text style={styles.sosButtonSub}>Free, multilingual government psychological helpline</Text>
							</View>
						</Pressable>

						{/* 988 Lifeline (USA / Global) */}
						<Pressable
							style={styles.sosButton}
							onPress={() => {
								Alert.alert('Connect to 988 Lifeline', 'Call 988 Suicide & Crisis Lifeline?', [
									{ text: 'Cancel', style: 'cancel' },
									{ text: 'Call 988', onPress: () => Linking.openURL('tel:988').catch(() => {}) }
								])
							}}
						>
							<Ionicons name="call-outline" size={18} color={brand.colors.ink} />
							<View style={styles.sosButtonCopy}>
								<Text style={styles.sosButtonText}>988 Suicide & Crisis Lifeline (US & Canada)</Text>
								<Text style={styles.sosButtonSub}>Confidential, toll-free 24/7 crisis counselor</Text>
							</View>
						</Pressable>

						{/* Crisis Text Line */}
						<Pressable
							style={styles.sosButton}
							onPress={() => {
								Linking.openURL('sms:741741?body=HOME').catch(() => {
									Alert.alert('Crisis Text Line', 'Send SMS with "HOME" to 741741 to connect with a crisis counselor.')
								})
							}}
						>
							<Ionicons name="chatbubble-ellipses-outline" size={18} color={brand.colors.ink} />
							<View style={styles.sosButtonCopy}>
								<Text style={styles.sosButtonText}>Crisis Text Line: Text HOME to 741741</Text>
								<Text style={styles.sosButtonSub}>Free, 24/7 support over SMS</Text>
							</View>
						</Pressable>
					</View>
				</View>
			</ScrollView>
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
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	breathingCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		alignItems: 'center',
		...shadows.soft
	},
	breathingTop: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		width: '100%',
		marginBottom: 16
	},
	breathingCardTitle: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink
	},
	calmPill: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 6
	},
	calmPillText: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.primary
	},
	breathingCircleContainer: {
		height: 180,
		alignItems: 'center',
		justifyContent: 'center',
		marginVertical: 10
	},
	breathingAnimatedCircle: {
		width: 120,
		height: 120,
		borderRadius: 60,
		backgroundColor: brand.colors.surfaceSoft,
		borderWidth: 2,
		borderColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	phaseText: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink
	},
	secText: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	breathingControlBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 24,
		paddingVertical: 14,
		borderRadius: 16,
		marginTop: 10,
		...shadows.soft
	},
	breathingControlBtnActive: {
		backgroundColor: brand.colors.surfaceSoft,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	breathingControlBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	card: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		...shadows.soft
	},
	cardHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 12
	},
	cardTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	cardDesc: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		lineHeight: 19,
		marginBottom: 12
	},
	sleepStatsRow: {
		flexDirection: 'row',
		backgroundColor: brand.colors.canvas,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14,
		marginBottom: 12
	},
	sleepBox: {
		flex: 1,
		alignItems: 'center'
	},
	sleepNumber: {
		fontSize: 22,
		fontWeight: '900',
		color: brand.colors.ink
	},
	sleepLabel: {
		fontSize: 9,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		letterSpacing: 0.5,
		marginTop: 2
	},
	sleepDivider: {
		width: 1,
		height: '100%',
		backgroundColor: brand.colors.border
	},
	sleepRecommendation: {
		fontSize: 12,
		lineHeight: 18,
		color: brand.colors.inkSoft
	},
	routineList: {
		gap: 10
	},
	routineRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingVertical: 6,
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border
	},
	routineText: {
		fontSize: 13,
		color: brand.colors.ink,
		flex: 1
	},
	routineTextDone: {
		textDecorationLine: 'line-through',
		color: brand.colors.inkSoft
	},
	sosCard: {
		backgroundColor: 'rgba(255, 245, 245, 0.95)',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'rgba(231, 76, 60, 0.25)',
		padding: 18,
		...shadows.soft
	},
	sosBody: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		lineHeight: 19,
		marginBottom: 14
	},
	sosButtonsList: {
		gap: 10
	},
	sosButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 13,
		borderRadius: 14
	},
	sosButtonText: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.ink
	},
	disclaimerBanner: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 10,
		backgroundColor: '#fef3c7',
		borderWidth: 1,
		borderColor: '#fde68a',
		padding: 14,
		borderRadius: 16
	},
	disclaimerCopy: {
		flex: 1
	},
	disclaimerTitle: {
		fontSize: 13,
		fontWeight: '700',
		color: '#92400e',
		marginBottom: 3
	},
	disclaimerBody: {
		fontSize: 12,
		lineHeight: 17,
		color: '#78350f'
	},
	sosButtonCopy: {
		flex: 1
	},
	sosButtonSub: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	sosHighlightBtn: {
		borderColor: 'rgba(231, 76, 60, 0.4)',
		backgroundColor: '#fff5f5'
	}
})
