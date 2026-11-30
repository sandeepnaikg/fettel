import React, { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type FlatListProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, usePathname } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useReducedMotion } from 'react-native-reanimated'

import { OnboardingNav } from '@/components/onboarding-nav'
import { markOnboardingComplete } from '@/lib/onboarding-state'

const SLIDES = [
  {
    id: '1',
    icon: 'leaf' as const,
    title: "You've set\nthe stage.",
    bold: 'Your intentions are locked in.',
    body: 'Everything you just shared helps Sage Mode shape a space that feels right for you — from the very first session.',
  },
  {
    id: '2',
    icon: 'hourglass' as const,
    title: 'One thing\nat a time.',
    bold: 'Focus is a practice, not a talent.',
    body: 'Sage Mode helps you show up for one task, one moment, one session. Small and steady is how real progress happens.',
  },
  {
    id: '3',
    icon: 'sunny' as const,
    title: 'Are you\nready?',
    bold: 'Prepare for deep work.',
    body: "We've set the tone and cleared the noise. Your first focused session begins now — let's make it count.",
  },
];

type Slide = (typeof SLIDES)[number]

const viewability = { itemVisiblePercentThreshold: 55 }
const slideInterval = 5_000

export default function CarouselScreen() {
	const pathname = usePathname()
	const { width } = useWindowDimensions()
	const [slideHeight, setSlideHeight] = useState<number>()
	const [activeIndex, setActiveIndex] = useState(0)
	const [isDragging, setIsDragging] = useState(false)
	const list = useRef<ComponentRef<typeof FlatList<Slide>>>(null)
	const finishing = useRef(false)
	const reduceMotion = useReducedMotion()

	const onViewableItemsChanged = useCallback<NonNullable<FlatListProps<Slide>['onViewableItemsChanged']>>(({ viewableItems }) => {
		const index = viewableItems[0]?.index
		if (index != null) setActiveIndex(index)
	}, [])

	const showSlide = useCallback((index: number) => {
		setActiveIndex(index)
		list.current?.scrollToOffset({ offset: index * width, animated: !reduceMotion })
	}, [reduceMotion, width])

	const isLast = activeIndex === SLIDES.length - 1

	useEffect(() => {
		if (pathname !== '/carousel' || isLast || isDragging) return

		const timer = setTimeout(() => showSlide(activeIndex + 1), slideInterval)
		return () => clearTimeout(timer)
	}, [activeIndex, isDragging, isLast, pathname, showSlide])

	const chooseSlide = (index: number) => {
		void Haptics.selectionAsync().catch(() => {})
		showSlide(index)
	}

	const finishOnboarding = async () => {
		if (finishing.current) return
		finishing.current = true
		await markOnboardingComplete()
		router.replace('/dashboard')
	}

	const handleNext = () => {
		if (isLast) {
			void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
			void finishOnboarding()
		} else {
			chooseSlide(activeIndex + 1)
		}
	}

	return (
		<View style={styles.root}>
			<Image
				source={require('../assets/images/onboarding-night-landscape.jpg')}
				style={StyleSheet.absoluteFill}
				contentFit="cover"
				contentPosition={{ left: '50%', top: '34%' }}
				pointerEvents="none"
				accessible={false}
			/>
			<LinearGradient
				colors={['rgba(7,12,36,0.20)', 'rgba(7,12,36,0.05)', 'rgba(7,12,36,0.40)', 'rgba(6,10,30,0.60)']}
				locations={[0, 0.40, 0.69, 1]}
				style={StyleSheet.absoluteFill}
				pointerEvents="none"
			/>
			<StatusBar style="light" />

			<SafeAreaView style={styles.fill}>
				<View style={styles.header}>
					<OnboardingNav backHref="/pillars" onSkip={finishOnboarding} />
				</View>

				<FlatList
					ref={list}
					data={SLIDES}
					keyExtractor={(item) => item.id}
					horizontal
					pagingEnabled
					showsHorizontalScrollIndicator={false}
					viewabilityConfig={viewability}
					onViewableItemsChanged={onViewableItemsChanged}
					onScrollBeginDrag={() => setIsDragging(true)}
					onScrollEndDrag={() => setIsDragging(false)}
					onLayout={({ nativeEvent }) => setSlideHeight(nativeEvent.layout.height)}
					getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
					style={styles.fill}
					renderItem={({ item, index }) => (
						<ScrollView
							style={[styles.slideViewport, { width, height: slideHeight }]}
							contentContainerStyle={styles.slide}
							alwaysBounceVertical={false}
							showsVerticalScrollIndicator={false}
							accessibilityElementsHidden={index !== activeIndex}
							importantForAccessibility={index === activeIndex ? 'auto' : 'no-hide-descendants'}
							aria-hidden={index !== activeIndex || undefined}
						>
							<View style={styles.textBlock}>
								<Ionicons name={item.icon} size={25} color="#ffe2b6" />
								<Text accessibilityRole="header" style={styles.title}>{item.title}</Text>
								<Text style={styles.subtitle}>{item.bold}</Text>
								<Text style={styles.body}>{item.body}</Text>
							</View>
						</ScrollView>
					)}
				/>

				<View style={styles.footer}>
					<View style={styles.pager}>
						{SLIDES.map((slide, index) => (
							<Pressable
								key={slide.id}
								accessibilityRole="button"
								accessibilityLabel={`Go to slide ${index + 1} of ${SLIDES.length}`}
								accessibilityState={{ selected: index === activeIndex }}
								style={styles.pageButton}
								onPress={() => chooseSlide(index)}
							>
								<View style={[styles.pageMark, index === activeIndex && styles.pageMarkActive]} />
							</Pressable>
						))}
					</View>

					<Pressable
						accessibilityRole="button"
						accessibilityLabel={isLast ? 'Start your first session' : 'Next'}
						style={({ pressed }) => [styles.continueButton, pressed && styles.pressed]}
						onPress={handleNext}
					>
						<Text style={styles.continueText}>{isLast ? 'Start your first session' : 'Next'}</Text>
						<Ionicons name="arrow-forward" size={19} color="#ffffff" />
					</Pressable>
				</View>
			</SafeAreaView>
		</View>
	)
}

const styles = StyleSheet.create({
	root: {
		flex: 1,
		backgroundColor: '#090f2e'
	},
	fill: {
		flex: 1
	},
	header: {
		width: '100%',
		maxWidth: 520,
		alignSelf: 'center',
		paddingHorizontal: 20,
		paddingTop: 10
	},
	slideViewport: {
		flexGrow: 0,
		flexShrink: 0
	},
	slide: {
		flexGrow: 1,
		justifyContent: 'flex-end',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 24,
		paddingBottom: 7
	},
	textBlock: {
		width: '100%',
		maxWidth: 480,
		gap: 8
	},
	title: {
		color: '#fff7ee',
		fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }),
		fontSize: 46,
		lineHeight: 49,
		letterSpacing: -1.05
	},
	subtitle: {
		color: '#ffe2b6',
		fontWeight: '700',
		fontSize: 16,
		lineHeight: 22
	},
	body: {
		color: '#e5e7f8',
		fontSize: 15,
		lineHeight: 22,
		maxWidth: 410
	},
	footer: {
		width: '100%',
		maxWidth: 520,
		alignSelf: 'center',
		paddingHorizontal: 20,
		paddingBottom: 18
	},
	pager: {
		flexDirection: 'row',
		gap: 2
	},
	pageButton: {
		minWidth: 44,
		minHeight: 44,
		justifyContent: 'center',
		paddingRight: 6
	},
	pageMark: {
		width: 32,
		height: 3,
		borderRadius: 999,
		backgroundColor: 'rgba(225,228,253,0.38)'
	},
	pageMarkActive: {
		backgroundColor: '#ffe2b6'
	},
	continueButton: {
		backgroundColor: '#0f0f0f',
		borderColor: 'rgba(255,255,255,0.23)',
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
