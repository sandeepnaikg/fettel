import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext, FlashcardDeckItem } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function FlashcardDecksScreen() {
	const { decks, addDeck, addCardToDeck, reviewDeckCard } = useAppContext()

	const [isCreatingDeck, setIsCreatingDeck] = useState(false)
	const [newDeckTitle, setNewDeckTitle] = useState('')
	const [newDeckSubject, setNewDeckSubject] = useState('')

	// Study Modal
	const [activeStudyDeck, setActiveStudyDeck] = useState<FlashcardDeckItem | null>(null)
	const [currentCardIndex, setCurrentCardIndex] = useState(0)
	const [showAnswer, setShowAnswer] = useState(false)

	// Add Card to Deck Modal
	const [activeDeckForNewCard, setActiveDeckForNewCard] = useState<FlashcardDeckItem | null>(null)
	const [newCardFront, setNewCardFront] = useState('')
	const [newCardBack, setNewCardBack] = useState('')

	const handleCreateDeck = () => {
		if (!newDeckTitle.trim()) return
		addDeck(newDeckTitle.trim(), newDeckSubject.trim() || 'General')
		setNewDeckTitle('')
		setNewDeckSubject('')
		setIsCreatingDeck(false)
	}

	const handleAddCard = (deckId: string) => {
		if (!newCardFront.trim() || !newCardBack.trim()) {
			Alert.alert('Required fields', 'Please provide both the front question and back answer.')
			return
		}
		addCardToDeck(deckId, newCardFront.trim(), newCardBack.trim())
		setNewCardFront('')
		setNewCardBack('')
		setActiveDeckForNewCard(null)
		Alert.alert('Card Added', 'New flashcard added to deck.')
	}

	const startStudy = (deck: FlashcardDeckItem) => {
		if (deck.cards.length === 0) {
			Alert.alert('Deck Empty', 'Add a few cards to this deck first before starting revision.')
			return
		}
		setActiveStudyDeck(deck)
		setCurrentCardIndex(0)
		setShowAnswer(false)
	}

	const handleDeckReview = (isCorrect: boolean) => {
		if (!activeStudyDeck) return
		const currentCard = activeStudyDeck.cards[currentCardIndex]
		if (currentCard) {
			reviewDeckCard(activeStudyDeck.id, currentCard.id, isCorrect)
		}

		if (currentCardIndex < activeStudyDeck.cards.length - 1) {
			setCurrentCardIndex((prev) => prev + 1)
			setShowAnswer(false)
		} else {
			Alert.alert('Deck Completed! 🎉', 'You reviewed all cards in this deck.')
			setActiveStudyDeck(null)
			setCurrentCardIndex(0)
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<View style={styles.titleWrap}>
					<Text style={styles.headerTitle}>Flashcard Decks</Text>
					<Text style={styles.headerSubtitle}>{decks.length} customized study decks</Text>
				</View>
				<Pressable style={styles.addBtn} onPress={() => setIsCreatingDeck(true)}>
					<Ionicons name="add" size={22} color={brand.colors.ink} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{decks.map((deck) => {
					const totalCards = deck.cards.length
					const mastered = deck.cards.filter((c) => c.correctReviews >= 2).length
					const dueCards = deck.cards.filter((c) => c.reviews === 0 || c.correctReviews < 2).length
					const masteryRate = totalCards > 0 ? Math.round((mastered / totalCards) * 100) : 0

					return (
						<View key={deck.id} style={styles.deckCard}>
							<View style={styles.deckTopRow}>
								<View style={[styles.deckColorBar, { backgroundColor: deck.color }]} />
								<View style={styles.deckInfo}>
									<Text style={styles.deckTitle}>{deck.title}</Text>
									<Text style={styles.deckSubject}>
										{deck.subject} • {totalCards} cards total
									</Text>
								</View>
								<View style={styles.dueBadge}>
									<Text style={styles.dueNumber}>{dueCards}</Text>
									<Text style={styles.dueLabel}>DUE</Text>
								</View>
							</View>

							{/* Progress Bar */}
							<View style={styles.masteryTrack}>
								<View
									style={[
										styles.masteryFill,
										{ width: `${masteryRate}%`, backgroundColor: deck.color }
									]}
								/>
							</View>
							<Text style={styles.masteryText}>{masteryRate}% Mastery Rate</Text>

							{/* Actions */}
							<View style={styles.deckActionsRow}>
								<Pressable
									style={styles.addCardBtn}
									onPress={() => setActiveDeckForNewCard(deck)}
								>
									<Ionicons name="add-circle-outline" size={16} color={brand.colors.ink} />
									<Text style={styles.addCardBtnText}>Add Card</Text>
								</Pressable>

								<Pressable
									style={[styles.studyBtn, { backgroundColor: deck.color }]}
									onPress={() => startStudy(deck)}
								>
									<Ionicons name="play" size={14} color={brand.colors.ink} />
									<Text style={styles.studyBtnText}>Study Deck ({dueCards})</Text>
								</Pressable>
							</View>
						</View>
					)
				})}
			</ScrollView>

			{/* Create Deck Modal */}
			{isCreatingDeck && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setIsCreatingDeck(false)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>Create New Flashcard Deck</Text>
								<Pressable onPress={() => setIsCreatingDeck(false)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={brand.colors.ink} />
								</Pressable>
							</View>
							<TextInput
								style={styles.inputField}
								placeholder="Deck Title (e.g. Constitutional Law, Biology Units)"
								placeholderTextColor={brand.colors.inkSoft}
								value={newDeckTitle}
								onChangeText={setNewDeckTitle}
								autoFocus
							/>
							<TextInput
								style={styles.inputField}
								placeholder="Subject Tag (e.g. Polity, Medical, Econ)"
								placeholderTextColor={brand.colors.inkSoft}
								value={newDeckSubject}
								onChangeText={setNewDeckSubject}
							/>
							<Pressable style={styles.createDeckBtn} onPress={handleCreateDeck}>
								<Text style={styles.createDeckBtnText}>Create Deck</Text>
							</Pressable>
						</View>
					</View>
				</Modal>
			)}

			{/* Add Card Modal */}
			{activeDeckForNewCard && (
				<Modal
					visible
					transparent
					animationType="slide"
					onRequestClose={() => setActiveDeckForNewCard(null)}
				>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>Add Card to {activeDeckForNewCard.title}</Text>
								<Pressable onPress={() => setActiveDeckForNewCard(null)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={brand.colors.ink} />
								</Pressable>
							</View>
							<TextInput
								style={styles.inputField}
								placeholder="Front Question / Prompt"
								placeholderTextColor={brand.colors.inkSoft}
								value={newCardFront}
								onChangeText={setNewCardFront}
								autoFocus
							/>
							<TextInput
								style={[styles.inputField, { minHeight: 90, textAlignVertical: 'top' }]}
								placeholder="Back Answer / Explanation"
								placeholderTextColor={brand.colors.inkSoft}
								value={newCardBack}
								onChangeText={setNewCardBack}
								multiline
							/>
							<Pressable
								style={styles.createDeckBtn}
								onPress={() => handleAddCard(activeDeckForNewCard.id)}
							>
								<Text style={styles.createDeckBtnText}>Save Card</Text>
							</Pressable>
						</View>
					</View>
				</Modal>
			)}

			{/* Deck Study Modal */}
			{activeStudyDeck && (
				<Modal visible transparent animationType="fade" onRequestClose={() => setActiveStudyDeck(null)}>
					<View style={styles.studyBackdrop}>
						<View style={styles.studyCard}>
							<View style={styles.studyTop}>
								<Text style={styles.studyDeckLabel}>{activeStudyDeck.title}</Text>
								<Text style={styles.studyCounter}>
									{currentCardIndex + 1} / {activeStudyDeck.cards.length}
								</Text>
								<Pressable onPress={() => setActiveStudyDeck(null)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={brand.colors.ink} />
								</Pressable>
							</View>

							<View style={styles.cardPromptBox}>
								<Text style={styles.promptEyebrow}>FRONT PROMPT</Text>
								<Text style={styles.promptQuestion}>
									{activeStudyDeck.cards[currentCardIndex]?.front}
								</Text>
							</View>

							{showAnswer ? (
								<View style={styles.answerBox}>
									<Text style={styles.answerEyebrow}>CORRECT ANSWER</Text>
									<Text style={styles.answerContent}>
										{activeStudyDeck.cards[currentCardIndex]?.back}
									</Text>
								</View>
							) : (
								<Pressable style={styles.revealBtn} onPress={() => setShowAnswer(true)}>
									<Ionicons name="eye-outline" size={18} color={brand.colors.ink} />
									<Text style={styles.revealBtnText}>Reveal Answer</Text>
								</Pressable>
							)}

							{showAnswer && (
								<View style={styles.ratingRow}>
									<Pressable style={styles.ratingBtnAgain} onPress={() => handleDeckReview(false)}>
										<Ionicons name="refresh-outline" size={16} color={brand.colors.ink} />
										<Text style={styles.ratingBtnText}>Needs Review</Text>
									</Pressable>
									<Pressable style={styles.ratingBtnGood} onPress={() => handleDeckReview(true)}>
										<Ionicons name="checkmark-circle-outline" size={16} color={brand.colors.ink} />
										<Text style={styles.ratingBtnText}>Mastered (+15 XP)</Text>
									</Pressable>
								</View>
							)}
						</View>
					</View>
				</Modal>
			)}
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
	titleWrap: {
		flex: 1,
		marginLeft: 8
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	headerSubtitle: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	addBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	deckCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	deckTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		marginBottom: 12
	},
	deckColorBar: {
		width: 6,
		height: 44,
		borderRadius: 3
	},
	deckInfo: {
		flex: 1
	},
	deckTitle: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink
	},
	deckSubject: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	dueBadge: {
		alignItems: 'center',
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 12
	},
	dueNumber: {
		fontSize: 16,
		fontWeight: '900',
		color: brand.colors.ink
	},
	dueLabel: {
		fontSize: 9,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		letterSpacing: 0.5
	},
	masteryTrack: {
		height: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 3,
		overflow: 'hidden',
		marginBottom: 6
	},
	masteryFill: {
		height: '100%',
		borderRadius: 3
	},
	masteryText: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		fontWeight: '700',
		marginBottom: 12
	},
	deckActionsRow: {
		flexDirection: 'row',
		gap: 10
	},
	addCardBtn: {
		flex: 0.9,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 12,
		paddingVertical: 10
	},
	addCardBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	studyBtn: {
		flex: 1.1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		borderRadius: 12,
		paddingVertical: 10
	},
	studyBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(10,25,20,0.6)',
		justifyContent: 'flex-end'
	},
	modalCard: {
		backgroundColor: brand.colors.surface,
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		padding: 24,
		...shadows.card
	},
	modalHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16
	},
	modalHeaderTitle: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink
	},
	closeBtn: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	inputField: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: brand.colors.ink,
		marginBottom: 12
	},
	createDeckBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6
	},
	createDeckBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	studyBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(10,25,20,0.7)',
		justifyContent: 'center',
		alignItems: 'center',
		paddingHorizontal: 20
	},
	studyCard: {
		width: '100%',
		maxWidth: 380,
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		padding: 20,
		...shadows.card
	},
	studyTop: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16
	},
	studyDeckLabel: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.primary,
		textTransform: 'uppercase',
		letterSpacing: 0.8
	},
	studyCounter: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.inkSoft
	},
	cardPromptBox: {
		backgroundColor: brand.colors.canvas,
		borderRadius: 18,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		marginBottom: 14
	},
	promptEyebrow: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		letterSpacing: 1,
		marginBottom: 6
	},
	promptQuestion: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink,
		lineHeight: 25
	},
	answerBox: {
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 18,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		marginBottom: 16
	},
	answerEyebrow: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.primary,
		letterSpacing: 1,
		marginBottom: 6
	},
	answerContent: {
		fontSize: 15,
		fontWeight: '700',
		color: brand.colors.ink,
		lineHeight: 22
	},
	revealBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 16,
		paddingVertical: 14,
		marginBottom: 8
	},
	revealBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	ratingRow: {
		flexDirection: 'row',
		gap: 10
	},
	ratingBtnAgain: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingVertical: 13
	},
	ratingBtnGood: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.primary,
		borderRadius: 14,
		paddingVertical: 13
	},
	ratingBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
