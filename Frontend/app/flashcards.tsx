import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'

import { DashboardFlashcards } from '@/components/dashboard-flashcards'
import { HeaderNavButton } from '@/components/header-nav-button'
import { StudyCardCreator } from '@/components/study-card-creator'
import { WorkspaceAppearance, WorkspaceBackdrop } from '@/components/workspace-appearance'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'
import { studyLessons } from '@/constants/study-lessons'
import { useMarketContext } from '@/context/MarketContext'

const sections = [
	{ id: 'review', label: 'Review due' },
	{ id: 'create', label: 'Make cards' },
	{ id: 'notes', label: 'Saved notes' }
] as const

type Section = (typeof sections)[number]['id']
const reviewTopics = studyLessons.map(({ title }) => title)

export default function FlashcardsScreen() {
	const { section: initialSection, lesson: lessonId, deckId, browse } = useLocalSearchParams<{
		section?: string; lesson?: string; deckId?: string; browse?: string
	}>()
	const [section, setSection] = useState<Section>(initialSection === 'create' ? 'create' : initialSection === 'notes' ? 'notes' : 'review')
	const [feedback, setFeedback] = useState('')
	const [savedDeckId, setSavedDeckId] = useState<string>()
	const [browsing, setBrowsing] = useState(browse === '1')
	const { studyNotes, flashcards, dueFlashcards, createFlashcardsFromText, isLibraryLoaded } = useMarketContext()

	const reviewDeckId = savedDeckId ?? deckId
	const visibleCards = flashcards.filter((card) => reviewDeckId ? card.deckId === reviewDeckId : !card.example)
	const dueCount = reviewDeckId ? dueFlashcards.filter((card) => card.deckId === reviewDeckId).length : dueFlashcards.length
	const reviewCount = visibleCards.reduce((sum, card) => sum + card.reviews, 0)
	const correctCount = visibleCards.reduce((sum, card) => sum + card.correctReviews, 0)
	const accuracy = reviewCount ? `${Math.round((correctCount / reviewCount) * 100)}%` : '—'
	const recentNotes = [...studyNotes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4)
	const lesson = studyLessons.find(({ id }) => id === lessonId)

	return (
		<WorkspaceAppearance.Provider value={true}>
			<SafeAreaView style={styles.screen}>
				<WorkspaceBackdrop />
				<ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
					<View style={styles.header}>
						<HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
						<Text accessibilityRole="header" style={styles.title}>Study Cards</Text>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="Open flashcard decks"
							onPress={() => router.push('/flashcard-decks')}
							style={styles.decksButton}
						>
							<Ionicons name="albums-outline" size={17} color={colors.primary} />
							<Text style={styles.linkLabel}>Decks</Text>
						</Pressable>
					</View>

					<View style={styles.summary}>
						{[
							{ label: 'Due now', value: dueCount },
							{ label: 'Total cards', value: visibleCards.length },
							{ label: 'Accuracy', value: accuracy }
						].map(({ label, value }) => (
							<View key={label} style={styles.summaryItem}>
								<Text style={styles.summaryValue}>{value}</Text>
								<Text style={styles.summaryLabel}>{label}</Text>
							</View>
						))}
					</View>

					<View style={styles.tabs}>
						{sections.map(({ id, label }) => (
							<Pressable
								key={id}
								accessibilityRole="button"
								accessibilityState={{ selected: section === id }}
								style={[styles.tab, section === id && styles.tabSelected]}
								onPress={() => { setSection(id); setFeedback(''); if (id === 'review') setBrowsing(false) }}
							>
								<Text style={[styles.tabLabel, section === id && styles.tabLabelSelected]}>{label}</Text>
							</Pressable>
						))}
					</View>

					{feedback ? <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text> : null}

					{section === 'review' && <DashboardFlashcards key={reviewDeckId} fullScreen deckId={reviewDeckId} browse={browsing} reviewTopics={reviewTopics} />}

					{section === 'create' && (isLibraryLoaded ? (
						<StudyCardCreator initialDeckId={reviewDeckId} initialSource={lesson && { topic: `${lesson.subject} · ${lesson.title}`, text: lesson.notes }}
							onSaved={(message, next, targetDeckId) => {
								setFeedback(message)
								setSection(next)
								setBrowsing(false)
								if (targetDeckId) setSavedDeckId(targetDeckId)
							}} />
					) : <Text style={styles.secondaryText}>Loading your study library…</Text>)}

					{section === 'notes' && (
						<View style={styles.panel}>
							<Text accessibilityRole="header" style={styles.panelTitle}>Recent notes</Text>
							{recentNotes.length === 0 && <Text style={styles.secondaryText}>Save a note to make cards from it later.</Text>}
							{recentNotes.map((note) => {
								const count = flashcards.filter((card) => card.sourceTitle === note.id).length
								return (
									<View key={note.id} style={styles.note}>
										<View style={styles.noteCopy}>
											<Text style={styles.noteTitle} numberOfLines={2}>{note.title}</Text>
											<Text style={styles.secondaryText} numberOfLines={2}>{note.content}</Text>
										</View>
										{count > 0 ? (
											<Text style={styles.noteDetail}>{count} {count === 1 ? 'card' : 'cards'}</Text>
										) : (
											<Pressable
												accessibilityRole="button"
												accessibilityLabel={`Make cards from ${note.title}`}
												style={styles.decksButton}
												onPress={() => {
												const cards = createFlashcardsFromText(note.content, note.trackId, note.id, reviewDeckId)
													setFeedback(cards.length ? `${cards.length} ${cards.length === 1 ? 'card' : 'cards'} added.` : 'Add more detail to this note to make cards.')
												}}
											>
												<Text style={styles.linkLabel}>Make cards</Text>
											</Pressable>
										)}
									</View>
								)
							})}
						</View>
					)}
				</ScrollView>
			</SafeAreaView>
		</WorkspaceAppearance.Provider>
	)
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: colors.canvas },
	content: { ...workspaceContent, gap: 16, paddingBottom: 38 },
	header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	title: { ...workspaceHeading, flex: 1, fontSize: 32, lineHeight: 39 },
	decksButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 44, gap: 6, paddingHorizontal: 9 },
	linkLabel: { color: colors.primary, fontSize: 13, fontWeight: '700' },
	summary: { flexDirection: 'row', gap: 7, backgroundColor: colors.surface, borderRadius: 19, borderWidth: 1, borderColor: colors.border, padding: 9 },
	summaryItem: { flex: 1, borderRadius: 12, backgroundColor: colors.surfaceSoft, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 3 },
	summaryValue: { color: colors.ink, fontSize: 22, fontWeight: '700' },
	summaryLabel: { color: colors.inkSoft, fontSize: 11, textAlign: 'center', marginTop: 3 },
	tabs: { flexDirection: 'row', gap: 5, padding: 4, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 999 },
	tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999, paddingHorizontal: 3 },
	tabSelected: { backgroundColor: colors.action },
	tabLabel: { color: colors.inkSoft, fontSize: 12, fontWeight: '700', textAlign: 'center' },
	tabLabelSelected: { color: colors.onAction },
	feedback: { color: colors.primary, fontSize: 13 },
	panel: { gap: 12, padding: 16, borderRadius: 21, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
	panelTitle: { ...workspaceHeading, fontSize: 23, lineHeight: 29 },
	secondaryText: { color: colors.inkSoft, fontSize: 13, lineHeight: 19 },
	note: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 8 },
	noteCopy: { flex: 1, minWidth: 0, gap: 3 },
	noteTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
	noteDetail: { color: colors.primary, fontSize: 12 }
})
