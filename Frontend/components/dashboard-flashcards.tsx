import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, usePathname } from 'expo-router'
import { useReducedMotion } from 'react-native-reanimated'

import { StudyAvatar, studyAvatarFor, studyAvatarVoice } from '@/components/study-avatar'
import { useFlashcardSpeech } from '@/hooks/use-flashcard-speech'
import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'
import { useMarketContext, type Flashcard } from '@/context/MarketContext'
import { logEvent } from '@/lib/analytics'
import { reviewGrades, type ReviewGrade } from '@/lib/spaced-review'
import { reviewRecommendation, reviewTopic, type ReviewedCard } from '@/lib/review-recap'
import { studyEvidenceLabel } from '@/lib/study-card-drafts'

type PreviewCard = Pick<Flashcard, 'id' | 'front' | 'back' | 'trackId' | 'sourceTitle' | 'subject' | 'evidence' | 'origin'>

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
const noReviewTopics: readonly string[] = []

export function DashboardFlashcards({ fullScreen = false, deckId, browse = false, reviewTopics = noReviewTopics }: {
	fullScreen?: boolean
	deckId?: string
	browse?: boolean
	reviewTopics?: readonly string[]
}) {
	const { flashcards, flashcardDecks, dueFlashcards, studyNotes, reviewFlashcard, isLibraryLoaded } = useMarketContext()
	const { addXp } = useAppContext()
	const [selected, setSelected] = useState(0)
	const [revealedId, setRevealedId] = useState<string | null>(null)
	const [measuredWidth, setMeasuredWidth] = useState(0)
	const [reviewedCards, setReviewedCards] = useState<ReviewedCard[]>([])
	const { width } = useWindowDimensions()
	const list = useRef<ComponentRef<typeof FlatList<PreviewCard>>>(null)
	const lastReviewed = useRef<string | null>(null)
	const reduceMotion = useReducedMotion()
	const pathname = usePathname()
	const active = fullScreen ? pathname === '/flashcards' : pathname === '/dashboard'
	const { speaking, speak, stop, error } = useFlashcardSpeech(active)
	const [autoPlay, setAutoPlay] = useState(!fullScreen && !reduceMotion)

	const deck = flashcardDecks.find(({ id }) => id === deckId)
	const inDeck = deckId ? flashcards.filter((card) => card.deckId === deckId) : flashcards
	const dueInDeck = deckId ? dueFlashcards.filter((card) => card.deckId === deckId) : dueFlashcards
	const savedCards = inDeck.filter((card) => !card.example)
	const reviewMode = fullScreen && !browse
	const samples = !fullScreen && savedCards.length === 0
	const cards = fullScreen ? (browse ? inDeck : dueInDeck)
		: samples ? sampleCards : (dueInDeck.length ? dueInDeck : savedCards).slice(0, previewLimit)
	const activeIndex = Math.min(selected, Math.max(0, cards.length - 1))
	const activeCard = cards[activeIndex]
	const activeSource = studyNotes.find((note) => note.id === activeCard?.sourceTitle)?.title ?? ''
	const activeAvatar = studyAvatarFor(activeCard?.front ?? '', activeCard?.subject || activeSource, activeCard?.trackId)
	const frameWidth = measuredWidth || Math.min(680, Math.max(272, width - 40))
	const cardWidth = frameWidth - 16
	const stride = cardWidth + spacing
	const caption = !isLibraryLoaded ? 'Loading cards…' : browse ? `${inDeck.length} cards` : samples ? 'Sample cards'
		: dueInDeck.length ? `${dueInDeck.length} due · about ${Math.max(1, Math.round(dueInDeck.length / 3))} min`
			: inDeck.length ? 'All caught up' : 'No cards yet'

	const showCard = useCallback((index: number, animated: boolean) => {
		stop()
		setSelected(index)
		setRevealedId(null)
		list.current?.scrollToOffset({ offset: index * stride, animated })
	}, [stop, stride])

	useEffect(() => {
		if (fullScreen || !active || !autoPlay || speaking || revealedId || cards.length < 2) return
		const timer = setTimeout(() => {
			showCard((activeIndex + 1) % cards.length, !reduceMotion && activeIndex < cards.length - 1)
		}, 5_000)
		return () => clearTimeout(timer)
	}, [active, activeIndex, autoPlay, cards.length, fullScreen, reduceMotion, revealedId, showCard, speaking])

	const moveManually = (direction: -1 | 1) => {
		setAutoPlay(false)
		showCard(activeIndex + direction, !reduceMotion)
	}

	const reviewActiveCard = (grade: ReviewGrade) => {
		const current = dueInDeck[activeIndex]
		if (!reviewMode || !current || revealedId !== current.id) return
		const reviewKey = `${current.id}:${current.dueAt}`
		if (lastReviewed.current === reviewKey) return

		lastReviewed.current = reviewKey
		reviewFlashcard(current.id, grade)
		void logEvent('flashcard_reviewed')
		addXp(grade === 'again' ? 5 : 15)
		const sourceTitle = studyNotes.find((note) => note.id === current.sourceTitle)?.title
		const currentDeck = flashcardDecks.find(({ id }) => id === current.deckId)
		const topic = reviewTopic(current.front, [sourceTitle, currentDeck?.title, current.subject, currentDeck?.subject], reviewTopics)
		setReviewedCards((reviewed) => [...reviewed.filter(({ id }) => id !== current.id), {
			id: current.id, grade, prompt: current.front, topic,
		}])
		const remaining = dueInDeck.length - 1
		showCard(Math.min(activeIndex, Math.max(0, remaining - 1)), false)
	}

	return (
		<View style={styles.section} onLayout={({ nativeEvent }) => setMeasuredWidth(nativeEvent.layout.width)}>
			<View style={styles.header}>
				<View style={styles.headerCopy}>
					<Text accessibilityRole="header" style={styles.title}>{deck?.title ?? (fullScreen ? 'Review cards' : 'Flashcards')}</Text>
					<Text style={styles.caption}>{caption}</Text>
				</View>
				{!fullScreen && (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={samples ? 'Create flashcards' : dueInDeck.length ? 'Review due cards' : 'Open flashcard decks'}
						onPress={() => {
							if (!samples && !dueInDeck.length) router.push('/flashcard-decks')
							else router.push({ pathname: '/flashcards', params: { section: samples ? 'create' : 'review' } })
						}}
						style={styles.textButton}
					>
						<Text style={styles.textButtonLabel}>{samples ? 'Create cards' : dueInDeck.length ? 'Review due' : 'Open decks'}</Text>
						<Ionicons name="chevron-forward" size={14} color={colors.primary} />
					</Pressable>
				)}
			</View>
			{reviewMode && !activeCard && reviewedCards.length > 0 ? (
				<ReviewRecap reviews={reviewedCards} />
			) : !activeCard ? (
				<View style={styles.empty}>
					<Text style={styles.caption}>{!isLibraryLoaded ? 'Getting your library ready.' : browse || !inDeck.length
						? 'Add a card or import study notes to get started.'
						: 'There are no cards due right now. Your next reviews will appear here.'}</Text>
				</View>
			) : <>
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
					const source = studyNotes.find((note) => note.id === item.sourceTitle)?.title ?? ''
					const text = revealed ? item.back : item.front
					const evidence = revealed ? item.evidence : undefined
					const practiceLabel = revealed && item.origin === 'ai-topic' ? 'AI-generated practice' : undefined
					return (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={revealed
								? `Answer. ${text}${evidence ? `. ${studyEvidenceLabel(evidence)}. ${evidence.excerpt}` : practiceLabel ? `. ${practiceLabel}` : ''}`
								: `Question. ${text}`}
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
								{evidence && fullScreen && (
									<View style={styles.evidence}>
										<Text style={styles.cardLabel}>{studyEvidenceLabel(evidence)}</Text>
										<Text style={styles.caption}>{evidence.excerpt}</Text>
									</View>
								)}
								{practiceLabel && fullScreen && <Text style={styles.caption}>{practiceLabel}</Text>}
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
						{!fullScreen && <Pressable
							accessibilityRole="button"
							accessibilityLabel={autoPlay ? 'Pause carousel' : 'Play carousel'}
							onPress={() => setAutoPlay((playing) => !playing)}
							style={styles.arrowButton}
						>
							<Ionicons name={autoPlay ? 'pause' : 'play'} size={15} color={colors.primary} />
						</Pressable>}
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

			{reviewMode && revealedId === activeCard.id && (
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
			</>}
		</View>
	)
}

function ReviewRecap({ reviews }: { reviews: readonly ReviewedCard[] }) {
	const recommendation = reviewRecommendation(reviews)
	const subject = recommendation?.topic ?? 'Tricky flashcards'
	const count = recommendation ? recommendation.again + recommendation.hard : 0

	return (
		<View style={styles.recap}>
			<Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.recapTitle}>What should I revise next?</Text>
			{recommendation ? (
				<>
					<Text style={styles.recapTopic}>{subject}</Text>
					<Text style={styles.recapBody}>You marked {count} {count === 1 ? 'card' : 'cards'} {recommendation.topic ? 'on this topic ' : ''}as Again or Hard.</Text>
					<Text style={styles.recapBody}>Try answering this from memory.</Text>
					<Text style={styles.recapPrompt}>{recommendation.prompt}</Text>
					<Pressable accessibilityRole="button" style={styles.recapAction} onPress={() => router.push({
						pathname: '/pomodoro',
						params: { start: String(Date.now()), minutes: '10', subject },
					})}>
						<Ionicons name="timer-outline" size={17} color={colors.onAction} accessible={false} />
						<Text style={styles.correctButtonText}>Start 10-minute practice</Text>
					</Pressable>
				</>
			) : (
				<>
					<Text style={styles.recapBody}>You rated {reviews.length === 1 ? 'one card' : `all ${reviews.length} cards`} Good or Easy. Pick a different topic if you want to keep going.</Text>
					<Pressable accessibilityRole="button" style={styles.recapAction} onPress={() => router.push('/flashcard-decks')}>
						<Ionicons name="layers-outline" size={17} color={colors.onAction} accessible={false} />
						<Text style={styles.correctButtonText}>Browse another deck</Text>
					</Pressable>
				</>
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
	empty: { padding: 14, borderWidth: 1, borderRadius: 20, borderColor: colors.border, backgroundColor: colors.surface },
	recap: { padding: 16, gap: 8, borderWidth: 1, borderRadius: 20, borderColor: colors.border, backgroundColor: colors.surface },
	recapTitle: { ...workspaceHeading, fontSize: 23, lineHeight: 29 },
	recapTopic: { color: colors.primary, fontSize: 16, fontWeight: '800' },
	recapBody: { color: colors.inkSoft, fontSize: 13, lineHeight: 19 },
	recapPrompt: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' },
	recapAction: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 999, backgroundColor: colors.action, paddingHorizontal: 10, marginTop: 4 },
	evidence: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, marginTop: 10, paddingTop: 8 },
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
