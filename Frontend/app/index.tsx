import React, { useEffect, useRef } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { Animated, Dimensions, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'

import { OnboardingBackground } from '@/components/onboarding-background'
import { OnboardingCloud } from '@/components/onboarding-cloud'
import { markOnboardingComplete } from '@/lib/onboarding-state'

const { width, height } = Dimensions.get('window')

function CardsIllustration() {
	const float = useRef(new Animated.Value(0)).current

	useEffect(() => {
		Animated.loop(
			Animated.sequence([
				Animated.timing(float, {
					toValue: -10,
					duration: 2400,
					useNativeDriver: true
				}),
				Animated.timing(float, {
					toValue: 0,
					duration: 2400,
					useNativeDriver: true
				})
			])
		).start()
	}, [float])

	const SIDE_CARD_W = width * 0.32
	const SIDE_CARD_H = SIDE_CARD_W * 1.18
	const BACK_CARD_W = width * 0.6
	const BACK_CARD_H = BACK_CARD_W * 0.8
	const FRONT_CARD_W = width * 0.46
	const FRONT_CARD_H = FRONT_CARD_W * 1.08

	return (
		<View style={styles.cardsWrap}>
			<View
				style={[
					styles.peekCard,
					{
						left: -SIDE_CARD_W * 0.62,
						width: SIDE_CARD_W,
						height: SIDE_CARD_H,
						transform: [{ rotate: '-8deg' }]
					}
				]}
			>
				<Ionicons name="heart" size={SIDE_CARD_W * 0.38} color="rgba(140,200,182,0.50)" />
			</View>

			<View
				style={[
					styles.peekCard,
					{
						right: -SIDE_CARD_W * 0.6,
						top: -height * 0.015,
						width: SIDE_CARD_W,
						height: SIDE_CARD_H,
						transform: [{ rotate: '9deg' }]
					}
				]}
			>
				<Ionicons name="heart" size={SIDE_CARD_W * 0.38} color="rgba(140,200,182,0.50)" />
			</View>

			<View
				style={[
					styles.glassCard,
					{
						width: BACK_CARD_W,
						height: BACK_CARD_H,
						borderRadius: 34,
						transform: [{ rotate: '-6deg' }, { translateY: BACK_CARD_H * 0.28 }]
					}
				]}
			>
				<Ionicons name="heart" size={BACK_CARD_W * 0.34} color="rgba(140,200,182,0.60)" />
			</View>

			<Animated.View
				style={[
					styles.glassCard,
					styles.frontCardExtra,
					{
						width: FRONT_CARD_W,
						height: FRONT_CARD_H,
						borderRadius: 30,
						transform: [
							{ rotate: '5deg' },
							{ translateX: FRONT_CARD_W * 0.08 },
							{ translateY: -FRONT_CARD_H * 0.22 },
							{ translateY: float }
						]
					}
				]}
			>
				<OnboardingCloud size={FRONT_CARD_W * 0.84} />
			</Animated.View>
		</View>
	)
}

export default function OnboardingScreen() {
	const insets = useSafeAreaInsets()
	const fadeIn = useRef(new Animated.Value(0)).current
	const slideUp = useRef(new Animated.Value(26)).current

	useEffect(() => {
		Animated.parallel([
			Animated.timing(fadeIn, { toValue: 1, duration: 600, useNativeDriver: true }),
			Animated.timing(slideUp, { toValue: 0, duration: 600, useNativeDriver: true })
		]).start()
	}, [fadeIn, slideUp])

	const handleStart = () => {
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
		router.push('/contract')
	}

	const handleSkip = async () => {
		await Haptics.selectionAsync()
		try {
			await markOnboardingComplete()
		} catch (e) {
			console.warn('Failed to mark onboarding complete:', e)
		}
		router.replace('/(tabs)')
	}

	return (
		<View style={[styles.root, { paddingTop: insets.top }]}>
			<OnboardingBackground />

			<Animated.View style={[styles.textSection, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
				<Text style={styles.title}>{'Take a moment.\nYou\u2019re in a calm space.'}</Text>
				<Text style={styles.subtitle}>
					{'This app helps you explore your\nemotions, notice patterns, and feel\nsupported every day.'}
				</Text>
			</Animated.View>

			<Animated.View style={[styles.illustrationSection, { opacity: fadeIn }]}>
				<CardsIllustration />
			</Animated.View>

			<View style={[styles.bottomSection, { paddingBottom: Math.max(insets.bottom + 8, 20) }]}>
				<Pressable
					style={({ pressed }) => [styles.startButton, pressed && styles.startButtonPressed]}
					onPress={handleStart}
				>
					<Text style={styles.startButtonText}>Start Your Journey</Text>
				</Pressable>

				<Pressable
					onPress={() => router.push('/auth')}
					style={({ pressed }) => [styles.signInLinkWrap, pressed && { opacity: 0.6 }]}
					hitSlop={{ top: 12, bottom: 12, left: 24, right: 24 }}
				>
					<Text style={styles.signInLinkText}>
						Already have an account? <Text style={styles.signInLinkBold}>Sign In</Text>
					</Text>
				</Pressable>

				<Pressable onPress={handleSkip} style={styles.skipWrap}>
					<Text style={styles.skipText}>Skip</Text>
				</Pressable>
			</View>
		</View>
	)
}

const styles = createCompactStyles({
	root: {
		flex: 1,
		backgroundColor: '#eefaf5'
	},
	textSection: {
		paddingTop: height * 0.045,
		paddingHorizontal: 28,
		alignItems: 'center'
	},
	title: {
		textAlign: 'center',
		fontSize: 30,
		fontWeight: '800',
		color: '#111111',
		lineHeight: 38,
		letterSpacing: -0.4,
		marginBottom: 14
	},
	subtitle: {
		textAlign: 'center',
		fontSize: 16,
		fontWeight: '400',
		color: '#2e5545',
		lineHeight: 25
	},
	illustrationSection: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		overflow: 'hidden'
	},
	cardsWrap: {
		width: width,
		height: height * 0.44,
		alignItems: 'center',
		justifyContent: 'center'
	},
	peekCard: {
		position: 'absolute',
		backgroundColor: 'rgba(255,255,255,0.20)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.40)',
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 28
	},
	glassCard: {
		position: 'absolute',
		backgroundColor: 'rgba(255,255,255,0.30)',
		borderWidth: 1.2,
		borderColor: 'rgba(255,255,255,0.55)',
		alignItems: 'center',
		justifyContent: 'center',
		shadowColor: 'rgba(30,100,70,0.15)',
		shadowOffset: { width: 0, height: 10 },
		shadowOpacity: 1,
		shadowRadius: 22,
		elevation: 7
	},
	frontCardExtra: {
		backgroundColor: 'rgba(212,245,230,0.78)',
		borderColor: 'rgba(255,255,255,0.82)',
		shadowOffset: { width: 0, height: 16 },
		shadowRadius: 30,
		elevation: 14
	},
	bottomSection: {
		backgroundColor: '#ffffff',
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		borderBottomLeftRadius: 12,
		borderBottomRightRadius: 12,
		paddingTop: 24,
		paddingHorizontal: 24,
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: -4 },
		shadowOpacity: 0.06,
		shadowRadius: 14,
		elevation: 10
	},
	startButton: {
		width: '100%',
		backgroundColor: '#0f0f0f',
		borderRadius: 999,
		paddingVertical: 18,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 16,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.18,
		shadowRadius: 10,
		elevation: 6
	},
	startButtonPressed: {
		backgroundColor: '#2e2e2e',
		transform: [{ scale: 0.98 }]
	},
	startButtonText: {
		color: '#ffffff',
		fontSize: 17,
		fontWeight: '700',
		letterSpacing: 0.2
	},
	signInLinkWrap: {
		paddingVertical: 10,
		alignItems: 'center',
		justifyContent: 'center'
	},
	signInLinkText: {
		fontSize: 14,
		color: '#555555'
	},
	signInLinkBold: {
		fontWeight: '800',
		color: '#111111'
	},
	skipWrap: {
		minHeight: 44,
		paddingVertical: 12,
		paddingHorizontal: 24,
		marginTop: 6,
		alignItems: 'center',
		justifyContent: 'center'
	},
	skipText: {
		fontSize: 15,
		color: '#777',
		textDecorationLine: 'underline',
		textDecorationColor: '#a0a0a0',
		fontWeight: '400'
	}
})
