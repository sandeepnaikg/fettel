import React, { useEffect, useRef, useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import { Animated, Image, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { OnboardingBackground } from '@/components/onboarding-background'

const REFLECTIONS = [
	{
		id: '1',
		author: 'Lena',
		role: 'Mental Health Student',
		question: 'Why do I feel overwhelmed even on quiet days?',
		meta: '1k answers • 801 views',
		tags: ['stress', 'mindset', 'balance']
	},
	{
		id: '2',
		author: 'Maya',
		role: 'Working Mom',
		question: 'How do I stop guilt from following every break I take?',
		meta: '842 answers • 693 views',
		tags: ['rest', 'guilt', 'energy']
	},
	{
		id: '3',
		author: 'Nia',
		role: 'Community Mentor',
		question: 'Why do small tasks feel heavy when my mind is already full?',
		meta: '917 answers • 722 views',
		tags: ['clarity', 'burnout', 'focus']
	},
	{
		id: '4',
		author: 'Sara',
		role: 'Grad Student',
		question: 'What helps when I cannot tell if I need rest or motivation?',
		meta: '786 answers • 640 views',
		tags: ['reset', 'motivation', 'calm']
	},
	{
		id: '5',
		author: 'Ava',
		role: 'Design Lead',
		question: 'How do I hold space for feelings without losing the whole day?',
		meta: '1.2k answers • 905 views',
		tags: ['support', 'reflection', 'time']
	},
	{
		id: '6',
		author: 'Priya',
		role: 'Wellness Coach',
		question: 'Why does my body feel tense before anything has even happened?',
		meta: '954 answers • 744 views',
		tags: ['body', 'anxiety', 'grounding']
	}
] as const

const AVATAR = require('../assets/images/avatar.png')

type Reflection = (typeof REFLECTIONS)[number]

function ReflectionCard({ reflection, width, height }: { reflection: Reflection; width: number; height: number }) {
	return (
		<View style={[styles.card, { width, height }]}>
			<View style={styles.authorRow}>
				<Image source={AVATAR} style={styles.avatar} resizeMode="cover" />
				<View style={styles.authorMeta}>
					<Text style={styles.authorName}>{reflection.author}</Text>
					<Text style={styles.authorRole}>{reflection.role}</Text>
				</View>
			</View>

			<View>
				<Text style={styles.question}>{reflection.question}</Text>
				<Text style={styles.meta}>{reflection.meta}</Text>
			</View>

			<View style={styles.tagRow}>
				{reflection.tags.map((tag) => (
					<View key={tag} style={styles.tag}>
						<Text style={styles.tagText}>{tag}</Text>
					</View>
				))}
			</View>
		</View>
	)
}

export default function PillarsScreen() {
	const insets = useSafeAreaInsets()
	const { width, height } = useWindowDimensions()
	const [activeIndex, setActiveIndex] = useState(0)

	const cardWidth = Math.min(width - 52, 620)
	const cardHeight = Math.min(Math.max(height * 0.43, 372), 428)

	const translateX = useRef(new Animated.Value(0)).current
	const opacity = useRef(new Animated.Value(1)).current
	const scale = useRef(new Animated.Value(1)).current
	const directionRef = useRef<1 | -1>(1)
	const animatingRef = useRef(false)

	useEffect(() => {
		const timer = setInterval(() => {
			if (animatingRef.current) {
				return
			}

			const direction = directionRef.current
			animatingRef.current = true

			Animated.parallel([
				Animated.timing(translateX, {
					toValue: direction * (cardWidth * 0.22),
					duration: 360,
					useNativeDriver: true
				}),
				Animated.timing(opacity, {
					toValue: 0,
					duration: 300,
					useNativeDriver: true
				}),
				Animated.timing(scale, {
					toValue: 0.965,
					duration: 360,
					useNativeDriver: true
				})
			]).start(() => {
				setActiveIndex((previous) => (previous + 1) % REFLECTIONS.length)
				translateX.setValue(-direction * (cardWidth * 0.22))
				opacity.setValue(0)
				scale.setValue(0.965)

				Animated.parallel([
					Animated.spring(translateX, {
						toValue: 0,
						friction: 8,
						tension: 84,
						useNativeDriver: true
					}),
					Animated.timing(opacity, {
						toValue: 1,
						duration: 260,
						useNativeDriver: true
					}),
					Animated.spring(scale, {
						toValue: 1,
						friction: 8,
						tension: 84,
						useNativeDriver: true
					})
				]).start(() => {
					directionRef.current = direction === 1 ? -1 : 1
					animatingRef.current = false
				})
			})
		}, 2600)

		return () => clearInterval(timer)
	}, [cardWidth, opacity, scale, translateX])

	const handleContinue = () => {
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
		router.push('/carousel')
	}

	return (
		<View style={styles.root}>
			<StatusBar style="dark" />
			<OnboardingBackground />

			<View
				style={[
					styles.content,
					{
						paddingTop: insets.top + 10,
						paddingBottom: Math.max(insets.bottom + 24, 30)
					}
				]}
			>
				<View style={styles.topRow}>
					<Pressable onPress={() => router.back()} style={styles.backButton}>
						<Ionicons name="arrow-back" size={24} color="#222222" />
					</Pressable>
				</View>

				<View style={styles.header}>
					<Text style={styles.title}>Reflections</Text>
					<Text style={styles.subtitle}>Explore thoughts from the community</Text>
				</View>

				<View style={styles.stage}>
					<View style={[styles.cardAura, { width: cardWidth * 0.82, height: cardHeight * 0.68 }]} />
					<View style={[styles.stackCard, styles.stackCardBack, { width: cardWidth, height: cardHeight }]} />
					<View style={[styles.stackCard, styles.stackCardMiddle, { width: cardWidth, height: cardHeight }]} />

					<Animated.View
						style={[
							styles.activeCardWrap,
							{
								width: cardWidth,
								height: cardHeight,
								transform: [{ translateX }, { scale }],
								opacity
							}
						]}
					>
						<ReflectionCard reflection={REFLECTIONS[activeIndex]} width={cardWidth} height={cardHeight} />
					</Animated.View>
				</View>

				<View style={styles.indicatorRow}>
					{REFLECTIONS.map((reflection, index) => (
						<View
							key={reflection.id}
							style={[styles.indicator, index === activeIndex && styles.indicatorActive]}
						/>
					))}
				</View>

				<Pressable style={styles.continueButton} onPress={handleContinue}>
					<Text style={styles.continueButtonText}>Continue</Text>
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
	content: {
		flex: 1,
		paddingHorizontal: 22
	},
	topRow: {
		alignItems: 'flex-start'
	},
	backButton: {
		width: 52,
		height: 52,
		borderRadius: 26,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(255,255,255,0.56)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.72)',
		shadowColor: 'rgba(119, 187, 165, 0.22)',
		shadowOpacity: 1,
		shadowRadius: 24,
		shadowOffset: { width: 0, height: 10 },
		elevation: 4
	},
	header: {
		alignItems: 'center',
		marginTop: 24
	},
	title: {
		color: '#111111',
		fontSize: 44,
		lineHeight: 48,
		fontWeight: '800',
		letterSpacing: -1.4
	},
	subtitle: {
		marginTop: 16,
		color: '#2F3C35',
		fontSize: 17,
		lineHeight: 24,
		textAlign: 'center'
	},
	stage: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 12,
		marginBottom: 22
	},
	cardAura: {
		position: 'absolute',
		borderRadius: 999,
		backgroundColor: 'rgba(147, 232, 206, 0.52)'
	},
	stackCard: {
		position: 'absolute',
		borderRadius: 38,
		backgroundColor: 'rgba(255,255,255,0.36)',
		borderWidth: 1.2,
		borderColor: 'rgba(255,255,255,0.78)'
	},
	stackCardBack: {
		transform: [{ translateY: 22 }, { scale: 0.93 }, { rotate: '-4deg' }],
		opacity: 0.46
	},
	stackCardMiddle: {
		transform: [{ translateY: 10 }, { scale: 0.965 }, { rotate: '3deg' }],
		opacity: 0.68
	},
	activeCardWrap: {
		shadowColor: 'rgba(50, 90, 78, 0.18)',
		shadowOpacity: 1,
		shadowRadius: 28,
		shadowOffset: { width: 0, height: 18 },
		elevation: 10
	},
	card: {
		backgroundColor: 'rgba(255,255,255,0.97)',
		borderRadius: 38,
		borderWidth: 1.3,
		borderColor: 'rgba(255,255,255,0.82)',
		paddingHorizontal: 24,
		paddingTop: 24,
		paddingBottom: 24,
		justifyContent: 'space-between'
	},
	authorRow: {
		flexDirection: 'row',
		alignItems: 'center'
	},
	avatar: {
		width: 48,
		height: 48,
		borderRadius: 24,
		marginRight: 14
	},
	authorMeta: {
		flex: 1
	},
	authorName: {
		color: '#111111',
		fontSize: 18,
		lineHeight: 22,
		fontWeight: '700'
	},
	authorRole: {
		marginTop: 4,
		color: '#8A8E97',
		fontSize: 15,
		lineHeight: 20,
		fontWeight: '500'
	},
	question: {
		color: '#454C57',
		fontSize: 31,
		lineHeight: 36,
		fontWeight: '800',
		letterSpacing: -1
	},
	meta: {
		marginTop: 24,
		color: '#8A8E97',
		fontSize: 16,
		lineHeight: 22,
		fontWeight: '500'
	},
	tagRow: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 10
	},
	tag: {
		backgroundColor: 'rgba(186, 235, 214, 0.9)',
		borderRadius: 999,
		borderWidth: 1,
		borderColor: 'rgba(106, 207, 168, 0.36)',
		paddingHorizontal: 18,
		paddingVertical: 10
	},
	tagText: {
		color: '#111111',
		fontSize: 15,
		lineHeight: 18,
		fontWeight: '600'
	},
	indicatorRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		marginBottom: 14
	},
	indicator: {
		width: 8,
		aspectRatio: 1,
		borderRadius: 999,
		backgroundColor: 'rgba(17,17,17,0.18)'
	},
	indicatorActive: {
		width: 10,
		backgroundColor: '#111111'
	},
	continueButton: {
		backgroundColor: '#050505',
		borderRadius: 999,
		paddingVertical: 20,
		alignItems: 'center',
		justifyContent: 'center',
		shadowColor: 'rgba(0,0,0,0.18)',
		shadowOpacity: 1,
		shadowRadius: 18,
		shadowOffset: { width: 0, height: 10 },
		elevation: 8
	},
	continueButtonText: {
		color: '#FFFFFF',
		fontSize: 21,
		lineHeight: 24,
		fontWeight: '800'
	}
})
