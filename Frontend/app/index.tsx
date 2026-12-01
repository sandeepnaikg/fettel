import React, { useEffect, useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { Animated, AppState, Platform, Pressable, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEvent } from 'expo'
import { router, useSegments } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useVideoPlayer, VideoView } from 'expo-video'
import { useReducedMotion } from 'react-native-reanimated'

import { markOnboardingComplete } from '@/lib/onboarding-state'

function WelcomePoster() {
	return (
		<Image
			source={require('../assets/images/welcome-video-poster.jpg')}
			style={StyleSheet.absoluteFill}
			contentFit="cover"
			pointerEvents="none"
			accessible={false}
		/>
	)
}

function WelcomeVideo() {
	const [hasFrame, setHasFrame] = useState(false)
	const player = useVideoPlayer(require('../assets/videos/welcome-landscape.mp4'), (video) => {
		video.muted = true
		video.loop = true
	})
	const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing })

	useEffect(() => {
		player.play()
		const subscription = AppState.addEventListener('change', (state) => {
			if (state === 'active') player.play()
		})
		return () => subscription.remove()
	}, [player])

	return (
		<View
			style={StyleSheet.absoluteFill}
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<VideoView
				player={player}
				style={styles.video}
				contentFit="cover"
				surfaceType="textureView"
				nativeControls={false}
				playsInline
				onFirstFrameRender={() => setHasFrame(true)}
			/>
			{!hasFrame && !isPlaying && <WelcomePoster />}
		</View>
	)
}

export default function OnboardingScreen() {
	const insets = useSafeAreaInsets()
	const [segment] = useSegments()
	const reduceMotion = useReducedMotion()
	const [fadeIn] = useState(() => new Animated.Value(reduceMotion ? 1 : 0))
	const [slideUp] = useState(() => new Animated.Value(reduceMotion ? 0 : 26))

	useEffect(() => {
		if (reduceMotion) return

		const useNativeDriver = Platform.OS !== 'web'
		const animation = Animated.parallel([
			Animated.timing(fadeIn, { toValue: 1, duration: 600, useNativeDriver }),
			Animated.timing(slideUp, { toValue: 0, duration: 600, useNativeDriver })
		])
		animation.start()
		return () => animation.stop()
	}, [fadeIn, slideUp, reduceMotion])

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
		router.replace('/dashboard')
	}

	return (
		<View style={styles.root}>
			<View style={styles.hero}>
				{segment === undefined ? <WelcomeVideo /> : <WelcomePoster />}
				<View style={[styles.textSection, { paddingTop: insets.top + 24 }]}>
					<LinearGradient
						colors={['rgba(238,250,245,0.54)', 'rgba(238,250,245,0.44)', 'rgba(238,250,245,0)']}
						locations={[0, 0.8, 1]}
						style={[StyleSheet.absoluteFill, styles.textScrim]}
						pointerEvents="none"
					/>
					<Animated.View style={{ opacity: fadeIn, transform: [{ translateY: slideUp }] }}>
						<Text style={styles.title}>{'Take a moment.\nYou\u2019re in a calm space.'}</Text>
						<Text style={styles.subtitle}>
							{'This app helps you explore your\nemotions, notice patterns, and feel\nsupported every day.'}
						</Text>
					</Animated.View>
				</View>
			</View>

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

				<Pressable
					accessibilityRole="link"
					onPress={() => router.push('/revision-challenge')}
					style={styles.challengeLink}
				>
					<Text style={styles.challengeLinkText}>Try a free 5-minute Biology challenge</Text>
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
	hero: {
		flex: 1,
		overflow: 'hidden'
	},
	video: {
		width: '100%' as const,
		height: '100%' as const
	},
	textSection: {
		paddingHorizontal: 28,
		alignItems: 'center' as const
	},
	textScrim: {
		bottom: -32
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
	bottomSection: {
		marginTop: -16,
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
	},
	challengeLink: {
		minHeight: 44,
		justifyContent: 'center',
		paddingHorizontal: 5,
	},
	challengeLinkText: {
		textAlign: 'center',
		color: '#2e5545',
		fontSize: 14,
		fontWeight: '700',
	},
} satisfies Record<string, TextStyle | ViewStyle>)
