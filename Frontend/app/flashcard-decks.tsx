import { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { workspaceColors as colors, workspaceContent, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme'
import { useMarketContext, type FlashcardDeck } from '@/context/MarketContext'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function FlashcardDecksScreen() {
	const { flashcardDecks, flashcards, dueFlashcards, addFlashcardDeck, addFlashcardToDeck, isLibraryLoaded } = useMarketContext()
	const [isCreatingDeck, setIsCreatingDeck] = useState(false)
	const [newDeckTitle, setNewDeckTitle] = useState('')
	const [newDeckSubject, setNewDeckSubject] = useState('')
	const [activeDeckForNewCard, setActiveDeckForNewCard] = useState<FlashcardDeck | null>(null)
	const [newCardFront, setNewCardFront] = useState('')
	const [newCardBack, setNewCardBack] = useState('')

	const handleCreateDeck = () => {
		if (!addFlashcardDeck(newDeckTitle, newDeckSubject)) return
		setNewDeckTitle('')
		setNewDeckSubject('')
		setIsCreatingDeck(false)
	}

	const handleAddCard = (deckId: string) => {
		if (!newCardFront.trim() || !newCardBack.trim()) {
			Alert.alert('Required fields', 'Please provide both the front question and back answer.')
			return
		}
		if (!addFlashcardToDeck(deckId, newCardFront, newCardBack)) return
		setNewCardFront('')
		setNewCardBack('')
		setActiveDeckForNewCard(null)
		Alert.alert('Card added', 'Your new card is ready to review.')
	}

	return (
		<SafeAreaView style={styles.container}>
			<WorkspaceBackdrop />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
				<View style={styles.titleWrap}>
					<Text style={styles.headerTitle}>Flashcard Decks</Text>
					<Text style={styles.headerSubtitle}>{isLibraryLoaded ? `${flashcardDecks.length} study decks` : 'Loading your library…'}</Text>
				</View>
				<Pressable accessibilityRole="button" accessibilityLabel="Create deck" disabled={!isLibraryLoaded} style={styles.addBtn} onPress={() => setIsCreatingDeck(true)}>
					<Ionicons name="add" size={22} color={colors.ink} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{isLibraryLoaded && flashcardDecks.length === 0 && (
					<Text style={styles.deckSubject}>Create a deck to organise cards by subject.</Text>
				)}
				{flashcardDecks.map((deck) => {
					const deckCards = flashcards.filter((card) => card.deckId === deck.id)
					const totalCards = deckCards.length
					const mastered = deckCards.filter((card) => card.correctReviews >= 2).length
					const dueCards = dueFlashcards.filter((card) => card.deckId === deck.id).length
					const examples = totalCards > 0 && deckCards.every((card) => card.example)
					const masteryRate = totalCards > 0 ? Math.round((mastered / totalCards) * 100) : 0

					return (
						<View key={deck.id} style={styles.deckCard}>
							<View style={styles.deckTopRow}>
								<View style={[styles.deckColorBar, { backgroundColor: deck.color }]} />
								<View style={styles.deckInfo}>
									<Text style={styles.deckTitle}>{deck.title}</Text>
									<Text style={styles.deckSubject}>
										{deck.subject} · {examples ? 'Sample deck' : `${totalCards} ${totalCards === 1 ? 'card' : 'cards'}`}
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
									accessibilityRole="button"
									style={styles.addCardBtn}
									onPress={() => setActiveDeckForNewCard(deck)}
								>
									<Ionicons name="add-circle-outline" size={16} color={colors.ink} />
									<Text style={styles.addCardBtnText}>Add Card</Text>
								</Pressable>

								<Pressable
									accessibilityRole="button"
									disabled={!totalCards}
									style={[styles.studyBtn, !totalCards && styles.disabled]}
									onPress={() => router.push({ pathname: '/flashcards', params: { section: 'review',
										deckId: deck.id, browse: dueCards ? undefined : '1' } })}
								>
									<Ionicons name="play" size={14} color={colors.onAction} />
									<Text style={styles.studyBtnText}>{dueCards ? `Review due (${dueCards})` : 'View cards'}</Text>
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
									<Ionicons name="close" size={20} color={colors.ink} />
								</Pressable>
							</View>
							<TextInput
								style={styles.inputField}
								placeholder="Deck title (e.g. Cell Biology)"
								placeholderTextColor={colors.inkSoft}
								value={newDeckTitle}
								onChangeText={setNewDeckTitle}
								autoFocus
							/>
							<TextInput
								style={styles.inputField}
								placeholder="Subject (e.g. History, Biology, Maths)"
								placeholderTextColor={colors.inkSoft}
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
									<Ionicons name="close" size={20} color={colors.ink} />
								</Pressable>
							</View>
							<TextInput
								style={styles.inputField}
								placeholder="Front Question / Prompt"
								placeholderTextColor={colors.inkSoft}
								value={newCardFront}
								onChangeText={setNewCardFront}
								autoFocus
							/>
							<TextInput
								style={[styles.inputField, { minHeight: 90, textAlignVertical: 'top' }]}
								placeholder="Back Answer / Explanation"
								placeholderTextColor={colors.inkSoft}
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
							<Pressable
								accessibilityRole="button"
								style={styles.importBtn}
								onPress={() => {
									const deckId = activeDeckForNewCard.id
									setActiveDeckForNewCard(null)
									router.push({ pathname: '/flashcards', params: { section: 'create', deckId } })
								}}
							>
								<Text style={styles.importBtnText}>Make cards from study material</Text>
							</Pressable>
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
		backgroundColor: colors.canvas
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
	headerTitle: { ...workspaceHeading, fontSize: 28, lineHeight: 35 },
	headerSubtitle: {
		fontSize: 12,
		color: colors.inkSoft,
		marginTop: 2
	},
	addBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.primary,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	scrollContent: {
		...workspaceContent,
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	deckCard: {
		backgroundColor: colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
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
		color: colors.ink
	},
	deckSubject: {
		fontSize: 12,
		color: colors.inkSoft,
		marginTop: 2
	},
	dueBadge: {
		alignItems: 'center',
		backgroundColor: colors.surfaceSoft,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 12
	},
	dueNumber: {
		fontSize: 16,
		fontWeight: '900',
		color: colors.ink
	},
	dueLabel: {
		fontSize: 9,
		fontWeight: '800',
		color: colors.inkSoft,
		letterSpacing: 0.5
	},
	masteryTrack: {
		height: 6,
		backgroundColor: colors.surfaceSoft,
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
		color: colors.inkSoft,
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
		backgroundColor: colors.surfaceSoft,
		borderRadius: 12,
		paddingVertical: 10
	},
	addCardBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: colors.ink
	},
	studyBtn: {
		backgroundColor: colors.action,
		flex: 1.1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		borderRadius: 12,
		paddingVertical: 10
	},
	disabled: { opacity: 0.45 },
	importBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
	importBtnText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
	studyBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: colors.onAction
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(23,17,14,0.6)',
		justifyContent: 'flex-end'
	},
	modalCard: {
		backgroundColor: colors.surface,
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
		color: colors.ink
	},
	closeBtn: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	inputField: {
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: colors.ink,
		marginBottom: 12
	},
	createDeckBtn: {
		backgroundColor: colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6
	},
	createDeckBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.onAction
	},
})
