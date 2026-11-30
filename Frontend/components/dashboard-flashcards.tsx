import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, usePathname } from 'expo-router'
import { useReducedMotion } from 'react-native-reanimated'

import { StudyAvatar, studyAvatarFor, studyAvatarVoice } from '@/components/study-avatar'
import { useFlashcardSpeech } from '@/hooks/use-flashcard-speech'
import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'
import { useMarketContext, type Flashcard } from '@/context/MarketContext'
import { reviewGrades, type ReviewGrade } from '@/lib/spaced-review'

type PreviewCard = Pick<Flashcard, 'id' | 'front' | 'back' | 'trackId' | 'sourceTitle' | 'subject'>

const sampleCards: PreviewCard[] = [
	{
		id: 'sample-recall',
		front: 'What is active recall?',
		back: 'Bring an idea to mind from memory before checking your notes.'
	},
	{
		id: 'sample-math',
		front: 'How do you calculate the mean?',
		back: 'Add the values together, then divide by the number of values.',
		subject: 'Maths'
	},
	{
		id: 'sample-biology',
		front: 'What is the role of chlorophyll?',
		back: 'It absorbs light energy that plants use for photosynthesis.',
		subject: 'Biology'
	},
	{
		id: 'sample-computing',
		front: 'When would you use a loop in a programme?',
		back: 'Use a loop when you need to repeat a set of instructions, for example to check every item in a list.',
		subject: 'Computing'
	},
	{
		id: 'sample-history',
		front: 'How can you tell whether a diary is a primary source?',
		back: 'Ask whether its author recorded events first-hand. A diary can give direct evidence of what the writer observed and still reflect their point of view.',
		subject: 'History'
	},
	{
		id: 'sample-language',
		front: 'What makes two words cognates?',
		back: 'They come from a common origin. English “night” and German “Nacht” are examples.',
		subject: 'Languages'
	}
]

const spacing = 10
const previewLimit = 6

export function DashboardFlashcards({ fullScreen = false }: { fullScreen?: boolean }) {
	const { flashcards, dueFlashcards, studyNotes, reviewFlashcard } = useMarketContext()
	const [selected, setSelected] = useState(0)
	const [revealedId, setRevealedId] = useState<string | null>(null)
	const [measuredWidth, setMeasuredWidth] = useState(0)
	const { width } = useWindowDimensions()
	const list = useRef<ComponentRef<typeof FlatList<PreviewCard>>>(null)
	const lastReviewed = useRef<string | null>(null)
	const reduceMotion = useReducedMotion()
	const pathname = usePathname()
	const active = fullScreen ? pathname === '/flashcards' : pathname === '/dashboard'
	const { speaking, speak, stop, error } = useFlashcardSpeech(active)
	const [autoPlay, setAutoPlay] = useState(!reduceMotion)

	const samples = flashcards.length === 0
	const hasDue = dueFlashcards.length > 0
	const cards = samples ? sampleCards : (hasDue ? dueFlashcards : flashcards).slice(0, previewLimit)
	const activeIndex = Math.min(selected, cards.length - 1)
	const activeCard = cards[activeIndex]
	const activeSource = studyNotes.find((note) => note.id === activeCard.sourceTitle)?.title ?? activeCard.sourceTitle ?? ''
	const activeAvatar = studyAvatarFor(activeCard.front, activeCard.subject || activeSource, activeCard.trackId)
	const frameWidth = measuredWidth || Math.min(680, Math.max(272, width - 40))
	const cardWidth = frameWidth - 16
	const stride = cardWidth + spacing
	const caption = samples ? 'Sample cards' : hasDue ? `${dueFlashcards.length} due · about ${Math.max(1, Math.round(dueFlashcards.length / 3))} min` : 'All caught up'

	const showCard = useCallback((index: number, animated: boolean) => {
		stop()
		setSelected(index)
		setRevealedId(null)
		list.current?.scrollToOffset({ offset: index * stride, animated })
	}, [stop, stride])

	useEffect(() => {
		if (!active || !autoPlay || speaking || revealedId || cards.length < 2) return
		const timer = setTimeout(() => {
			showCard((activeIndex + 1) % cards.length, !reduceMotion && activeIndex < cards.length - 1)
		}, 5_000)
		return () => clearTimeout(timer)
	}, [active, activeIndex, autoPlay, cards.length, reduceMotion, revealedId, showCard, speaking])

	const moveManually = (direction: -1 | 1) => {
		setAutoPlay(false)
		showCard(activeIndex + direction, !reduceMotion)
	}

	const reviewActiveCard = (grade: ReviewGrade) => {
		if (!hasDue || revealedId !== activeCard.id || lastReviewed.current === activeCard.id) return

		lastReviewed.current = activeCard.id
		reviewFlashcard(activeCard.id, grade)
		const remaining = Math.min(previewLimit, dueFlashcards.length - 1)
		showCard(Math.min(activeIndex, Math.max(0, remaining - 1)), false)
	}

	return (
		<View style={styles.section} onLayout={({ nativeEvent }) => setMeasuredWidth(nativeEvent.layout.width)}>
			<View style={styles.header}>
				<View style={styles.headerCopy}>
					<Text accessibilityRole="header" style={styles.title}>{fullScreen ? 'Review cards' : 'Flashcards'}</Text>
					<Text style={styles.caption}>{caption}</Text>
				</View>
				{!fullScreen && (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={samples ? 'Create flashcards' : 'Open flashcard deck'}
						onPress={() => router.push({ pathname: '/flashcards', params: { section: samples ? 'create' : 'review' } })}
						style={styles.textButton}
					>
						<Text style={styles.textButtonLabel}>{samples ? 'Create cards' : 'Open deck'}</Text>
						<Ionicons name="chevron-forward" size={14} color={colors.primary} />
					</Pressable>
				)}
			</View>
			<FlatList
				ref={list}
				horizontal
				data={cards}
				keyExtractor={(card) => card.id}
				showsHorizontalScrollIndicator={false}
				snapToInterval={stride}
				decelerationRate="fast"
				contentContainerStyle={{ paddingRight: frameWidth - cardWidth }}
				style={styles.list}
				ItemSeparatorComponent={CardSeparator}
				getItemLayout={(_, index) => ({ length: stride, offset: stride * index, index })}
				scrollEventThrottle={16}
				onScrollBeginDrag={() => {
					setAutoPlay(false)
					stop()
				}}
				onScroll={({ nativeEvent }) => {
					const index = Math.max(0, Math.min(cards.length - 1, Math.round(nativeEvent.contentOffset.x / stride)))
					if (index !== activeIndex) {
						setSelected(index)
						setRevealedId(null)
					}
				}}
				renderItem={({ item, index }) => {
					const selectedCard = index === activeIndex
					const revealed = revealedId === item.id
					const source = studyNotes.find((note) => note.id === item.sourceTitle)?.title ?? item.sourceTitle ?? ''
					const text = revealed ? item.back : item.front
					return (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={revealed ? `Answer. ${text}` : `Question. ${text}`}
							accessibilityHint={revealed ? 'Shows the question' : 'Reveals the answer'}
							aria-hidden={!selectedCard}
							accessibilityElementsHidden={!selectedCard}
							importantForAccessibility={selectedCard ? 'auto' : 'no-hide-descendants'}
							style={({ pressed }) => [styles.card, { width: cardWidth }, revealed && styles.cardRevealed, pressed && styles.pressed]}
							onPress={() => {
								if (selectedCard) {
									stop()
									setRevealedId(revealed ? null : item.id)
								} else {
									setAutoPlay(false)
									showCard(index, !reduceMotion)
								}
							}}
						>
							<View style={styles.cardCopy}>
								<Text style={styles.cardLabel}>{revealed ? 'Answer' : 'Question'}</Text>
								<Text style={styles.cardText}>{text}</Text>
								<Text style={styles.cardHint}>{revealed ? 'Show question' : 'Tap to reveal'}</Text>
							</View>
							<StudyAvatar
								name={studyAvatarFor(item.front, item.subject || source, item.trackId)}
								moving={active && selectedCard}
								speaking={speaking && selectedCard}
								large={fullScreen && frameWidth > 310}
							/>
						</Pressable>
					)
				}}
			/>

			<View style={styles.controls}>
				{cards.length > 1 && (
					<View style={styles.pager}>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="Previous flashcard"
							disabled={activeIndex === 0}
							onPress={() => moveManually(-1)}
							style={[styles.arrowButton, activeIndex === 0 && styles.arrowDisabled]}
						>
							<Ionicons name="chevron-back" size={17} color={colors.primary} />
						</Pressable>
						<Text accessibilityLiveRegion="polite" style={styles.pageCount}>{activeIndex + 1} of {cards.length}</Text>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="Next flashcard"
							disabled={activeIndex === cards.length - 1}
							onPress={() => moveManually(1)}
							style={[styles.arrowButton, activeIndex === cards.length - 1 && styles.arrowDisabled]}
						>
							<Ionicons name="chevron-forward" size={17} color={colors.primary} />
						</Pressable>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={autoPlay ? 'Pause carousel' : 'Play carousel'}
							onPress={() => setAutoPlay((playing) => !playing)}
							style={styles.arrowButton}
						>
							<Ionicons name={autoPlay ? 'pause' : 'play'} size={15} color={colors.primary} />
						</Pressable>
					</View>
				)}
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={speaking ? 'Stop speaking' : 'Listen to flashcard'}
					onPress={() => { void speak(revealedId === activeCard.id ? activeCard.back : activeCard.front, studyAvatarVoice[activeAvatar]) }}
					style={styles.listenButton}
				>
					<Ionicons name={speaking ? 'stop' : 'volume-high-outline'} size={17} color={colors.primary} />
					<Text style={styles.textButtonLabel}>{speaking ? 'Stop' : 'Listen'}</Text>
				</Pressable>
			</View>
			{error ? <Text accessibilityRole="alert" style={styles.voiceError}>{error}</Text> : null}

			{hasDue && revealedId === activeCard.id && (
				<View style={styles.reviewActions}>
					{reviewGrades.map((grade) => (
						<Pressable key={grade} accessibilityRole="button" onPress={() => reviewActiveCard(grade)}
							style={({ pressed }) => [styles.reviewButton, grade === 'good' && styles.correctButton, pressed && styles.pressed]}>
							<Text style={grade === 'good' ? styles.correctButtonText : styles.reviewButtonText}>
								{grade.charAt(0).toUpperCase() + grade.slice(1)}
							</Text>
						</Pressable>
					))}
				</View>
			)}
		</View>
	)
}

function CardSeparator() {
	return <View style={styles.separator} />
}

const styles = StyleSheet.create({
	section: { gap: 9 },
	header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
	headerCopy: { flex: 1 },
	title: { ...workspaceHeading, fontSize: 26, lineHeight: 32 },
	caption: { color: colors.inkSoft, fontSize: 12, lineHeight: 17 },
	textButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
	textButtonLabel: { color: colors.primary, fontSize: 13, fontWeight: '700' },
	list: { flexGrow: 0 },
	separator: { width: spacing },
	card: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 9,
		minHeight: 128,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 20,
		backgroundColor: colors.surface,
		padding: 13
	},
	cardRevealed: { backgroundColor: colors.primarySoft },
	cardCopy: { flex: 1, minWidth: 0 },
	cardLabel: { color: colors.primary, fontSize: 11, fontWeight: '800', marginBottom: 5 },
	cardText: { color: colors.ink, fontSize: 16, lineHeight: 21, fontWeight: '600' },
	cardHint: { color: colors.inkSoft, fontSize: 11, lineHeight: 16, marginTop: 7 },
	pressed: { opacity: 0.8 },
	controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: -4 },
	pager: { flexDirection: 'row', alignItems: 'center' },
	listenButton: { flexDirection: 'row', minHeight: 44, alignItems: 'center', gap: 6, paddingHorizontal: 8 },
	voiceError: { color: colors.danger, fontSize: 12, lineHeight: 17 },
	arrowButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
	arrowDisabled: { opacity: 0.42 },
	pageCount: { color: colors.inkSoft, fontSize: 12, minWidth: 42, textAlign: 'center' },
	reviewActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	reviewButton: {
		minHeight: 44,
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 999,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.surface
	},
	reviewButtonText: { color: colors.ink, fontWeight: '700', fontSize: 13 },
	correctButton: { backgroundColor: colors.action },
	correctButtonText: { color: colors.onAction, fontWeight: '800', fontSize: 13 }
})
