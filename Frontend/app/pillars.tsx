import React, { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type FlatListProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router, usePathname } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as Haptics from 'expo-haptics'
import { useReducedMotion } from 'react-native-reanimated'

import { OnboardingNav } from '@/components/onboarding-nav'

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

const avatar = require('../assets/images/avatar.png')
const reflectionInterval = 5_000
const viewability = { itemVisiblePercentThreshold: 55 }
type Reflection = (typeof REFLECTIONS)[number]

export default function PillarsScreen() {
	const pathname = usePathname()
	const { width } = useWindowDimensions()
	const cardWidth = width > 40 ? Math.min(width - 40, 480) : 350
	const [activeIndex, setActiveIndex] = useState(0)
	const [isDragging, setIsDragging] = useState(false)
	const list = useRef<ComponentRef<typeof FlatList<Reflection>>>(null)
	const reduceMotion = useReducedMotion()

	const onViewableItemsChanged = useCallback<NonNullable<FlatListProps<Reflection>['onViewableItemsChanged']>>(({ viewableItems }) => {
		const index = viewableItems[0]?.index
		if (index != null) setActiveIndex(index)
	}, [])

	const showReflection = useCallback((current: number, direction: -1 | 1) => {
		const index = (current + direction + REFLECTIONS.length) % REFLECTIONS.length
		list.current?.scrollToOffset({
			offset: index * cardWidth,
			animated: !reduceMotion && Math.abs(index - current) === 1
		})
		setActiveIndex(index)
	}, [cardWidth, reduceMotion])

	useEffect(() => {
		if (pathname !== '/pillars' || isDragging) return

		const timer = setTimeout(() => showReflection(activeIndex, 1), reflectionInterval)
		return () => clearTimeout(timer)
	}, [activeIndex, isDragging, pathname, showReflection])

	const browse = (direction: -1 | 1) => {
		void Haptics.selectionAsync().catch(() => {})
		showReflection(activeIndex, direction)
	}

	const handleContinue = () => {
		void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
		router.push('/carousel')
	}

	return (
		<View style={styles.root}>
			<Image
				source={require('../assets/images/reflections-landscape.jpg')}
				style={StyleSheet.absoluteFill}
				contentFit="cover"
				contentPosition={{ left: '50%', top: '36%' }}
				pointerEvents="none"
				accessible={false}
			/>
			<LinearGradient
				colors={['rgba(16,10,39,0.55)', 'rgba(16,10,39,0.12)', 'rgba(10,12,35,0.50)']}
				locations={[0, 0.43, 1]}
				style={StyleSheet.absoluteFill}
				pointerEvents="none"
			/>
			<StatusBar style="light" />

			<SafeAreaView style={styles.fill}>
				<ScrollView
					contentContainerStyle={styles.scrollContent}
					showsVerticalScrollIndicator={false}
					alwaysBounceVertical={false}
					overScrollMode="never"
				>
					<View style={styles.content}>
						<OnboardingNav backHref="/manifestation" />
						<Text accessibilityRole="header" style={styles.title}>Reflections</Text>
						<Text style={styles.subtitle}>Explore thoughts from the community.</Text>

						<View style={styles.bottom}>
							<FlatList
								ref={list}
								data={REFLECTIONS}
								keyExtractor={(item) => item.id}
								horizontal
								pagingEnabled
								showsHorizontalScrollIndicator={false}
								viewabilityConfig={viewability}
								onViewableItemsChanged={onViewableItemsChanged}
								onScrollBeginDrag={() => setIsDragging(true)}
								onScrollEndDrag={() => setIsDragging(false)}
								getItemLayout={(_, index) => ({ length: cardWidth, offset: cardWidth * index, index })}
								style={styles.list}
								renderItem={({ item: reflection, index }) => (
									<View
										style={[styles.card, { width: cardWidth }]}
										accessibilityElementsHidden={index !== activeIndex}
										importantForAccessibility={index === activeIndex ? 'auto' : 'no-hide-descendants'}
										aria-hidden={index !== activeIndex || undefined}
									>
										<View style={styles.authorRow}>
											<Image source={avatar} style={styles.avatar} contentFit="cover" accessible={false} />
											<View style={styles.authorCopy}>
												<Text style={styles.author}>{reflection.author}</Text>
												<Text style={styles.role}>{reflection.role}</Text>
											</View>
										</View>
										<Text style={styles.question}>{reflection.question}</Text>
										<Text style={styles.meta}>{reflection.meta}</Text>
										<View style={styles.tags}>
											{reflection.tags.map((tag) => (
												<Text key={tag} style={styles.tag}>{tag}</Text>
											))}
										</View>
									</View>
								)}
							/>

							<View style={styles.pager}>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel="Previous reflection"
									style={({ pressed }) => [styles.pagerButton, pressed && styles.pressed]}
									onPress={() => browse(-1)}
								>
									<Ionicons name="chevron-back" size={18} color="#fff7f4" />
								</Pressable>
								<Text accessibilityLiveRegion="polite" style={styles.pageCount}>
									{activeIndex + 1} of {REFLECTIONS.length}
								</Text>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel="Next reflection"
									style={({ pressed }) => [styles.pagerButton, pressed && styles.pressed]}
									onPress={() => browse(1)}
								>
									<Ionicons name="chevron-forward" size={18} color="#fff7f4" />
								</Pressable>
							</View>

							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Continue"
								style={({ pressed }) => [styles.continueButton, pressed && styles.pressed]}
								onPress={handleContinue}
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
		backgroundColor: '#171638'
	},
	fill: {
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
		marginTop: 25,
		color: '#fff7f4',
		fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }),
		fontSize: 44,
		lineHeight: 48,
		letterSpacing: -0.8
	},
	subtitle: {
		marginTop: 6,
		color: '#f5e5f0',
		fontSize: 16,
		lineHeight: 23
	},
	bottom: {
		marginTop: 'auto',
		paddingTop: 64
	},
	list: {
		flexGrow: 0
	},
	card: {
		backgroundColor: 'rgba(15,16,43,0.78)',
		borderColor: 'rgba(236,217,255,0.4)',
		borderWidth: 1,
		borderRadius: 22,
		padding: 18,
		gap: 10
	},
	authorRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		marginBottom: 3
	},
	avatar: {
		width: 38,
		height: 38,
		borderRadius: 19
	},
	authorCopy: {
		flex: 1,
		gap: 2
	},
	author: {
		color: '#fff7f4',
		fontSize: 15,
		fontWeight: '800'
	},
	role: {
		color: '#e5d7ed',
		fontSize: 12,
		lineHeight: 17
	},
	question: {
		color: '#fff7f4',
		fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }),
		fontSize: 27,
		lineHeight: 32,
		letterSpacing: -0.25
	},
	meta: {
		color: '#e5d7ed',
		fontSize: 12,
		lineHeight: 17
	},
	tags: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 6,
		marginTop: 3
	},
	tag: {
		color: '#f7ebff',
		fontSize: 12,
		fontWeight: '600',
		backgroundColor: 'rgba(213,183,249,0.16)',
		borderRadius: 999,
		paddingHorizontal: 11,
		paddingVertical: 6
	},
	pager: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 14,
		marginVertical: 10
	},
	pagerButton: {
		width: 44,
		minHeight: 44,
		alignItems: 'center',
		justifyContent: 'center',
		borderColor: 'rgba(236,217,255,0.33)',
		borderWidth: 1,
		borderRadius: 999,
		backgroundColor: 'rgba(15,16,43,0.66)'
	},
	pageCount: {
		color: '#f4e7f3',
		fontSize: 13,
		fontWeight: '700'
	},
	continueButton: {
		backgroundColor: '#0f0f0f',
		borderColor: 'rgba(255,255,255,0.22)',
		borderWidth: 1,
		borderRadius: 999,
		minHeight: 54,
		paddingVertical: 12,
		paddingHorizontal: 16,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 9
	},
	continueText: {
		color: '#ffffff',
		fontSize: 16,
		fontWeight: '800'
	},
	pressed: {
		opacity: 0.8
	}
})
