import React, { useState, useMemo } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Modal } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { workspaceColors as colors, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme'
import { useMarketContext } from '@/context/MarketContext'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { HeaderNavButton } from '@/components/header-nav-button'
import { EmptyState } from '@/components/empty-state'

const SUBJECT_TAGS = ['All', 'Polity', 'History', 'Economics', 'Science', 'Ethics', 'General']

export default function NotesLibraryScreen() {
	const { studyNotes, addStudyNote, deleteStudyNote, createFlashcardsFromText, flashcards, isLibraryLoaded } = useMarketContext()

	const [searchQuery, setSearchQuery] = useState('')
	const [selectedTag, setSelectedTag] = useState('All')
	const [activeNote, setActiveNote] = useState<{ id: string; title: string; content: string; updatedAt: number } | null>(null)

	// New Note Form
	const [isCreatingNote, setIsCreatingNote] = useState(false)
	const [newTitle, setNewTitle] = useState('')
	const [newContent, setNewContent] = useState('')

	const filteredNotes = useMemo(() => {
		return studyNotes.filter((note) => {
			const matchesQuery =
				note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
				note.content.toLowerCase().includes(searchQuery.toLowerCase())

			if (selectedTag === 'All') return matchesQuery
			const matchesTag =
				note.title.toLowerCase().includes(selectedTag.toLowerCase()) ||
				note.content.toLowerCase().includes(selectedTag.toLowerCase())
			return matchesQuery && matchesTag
		})
	}, [studyNotes, searchQuery, selectedTag])

	const handleSaveNewNote = (makeCards: boolean) => {
		if (!newContent.trim()) {
			Alert.alert('Content required', 'Please enter some study notes or key concepts.')
			return
		}
		const title = newTitle.trim() || 'Study Capture'
		const note = addStudyNote(title, newContent.trim())
		if (makeCards && note) {
			const cards = createFlashcardsFromText(newContent.trim(), undefined, note.id)
			Alert.alert(cards.length ? 'Cards created' : 'Note saved',
				cards.length ? 'Your cards are in your revision library.' : 'Add more detail to this note to make cards.')
		}
		setNewTitle('')
		setNewContent('')
		setIsCreatingNote(false)
	}

	const handleGenerateCardsFromNote = (note: { id: string; title: string; content: string }) => {
		const cards = createFlashcardsFromText(note.content, undefined, note.id)
		if (!cards.length) {
			Alert.alert('Cards unavailable', 'Add more detail to the note and try again.')
			return
		}
		Alert.alert('Flashcards Generated', `Revision cards created from "${note.title}".`, [
			{ text: 'Review due', onPress: () => router.push({ pathname: '/flashcards', params: { section: 'review', deckId: cards[0].deckId } }) },
			{ text: 'OK' }
		])
	}

	const handleDeleteNote = (id: string, title: string) => {
		Alert.alert('Delete note?', `"${title}" will be permanently removed.`, [
			{ text: 'Cancel', style: 'cancel' },
			{
				text: 'Delete',
				style: 'destructive',
				onPress: () => {
					deleteStudyNote(id)
					if (activeNote?.id === id) setActiveNote(null)
				}
			}
		])
	}

	return (
		<SafeAreaView style={styles.container}>
			<WorkspaceBackdrop />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
				<View style={styles.titleWrap}>
					<Text style={styles.headerTitle}>Notes & Knowledge Library</Text>
					<Text style={styles.headerSubtitle}>{studyNotes.length} captures preserved</Text>
				</View>
				<Pressable accessibilityRole="button" accessibilityLabel="Add a note" disabled={!isLibraryLoaded}
					style={styles.addBtn} onPress={() => setIsCreatingNote(true)}>
					<Ionicons name="add" size={22} color={colors.ink} />
				</Pressable>
			</View>

			{/* Search Bar */}
			<View style={styles.searchBarWrap}>
				<Ionicons name="search" size={18} color={colors.inkSoft} />
				<TextInput
					style={styles.searchInput}
					placeholder="Search notes, concepts, formulas..."
					placeholderTextColor={colors.inkSoft}
					value={searchQuery}
					onChangeText={setSearchQuery}
				/>
				{searchQuery.length > 0 && (
					<Pressable onPress={() => setSearchQuery('')}>
						<Ionicons name="close-circle" size={18} color={colors.inkSoft} />
					</Pressable>
				)}
			</View>

			{/* Subject / Tag Chips */}
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				contentContainerStyle={styles.tagScrollContent}
			>
				{SUBJECT_TAGS.map((tag) => {
					const isSelected = selectedTag === tag
					return (
						<Pressable
							key={tag}
							style={[styles.tagChip, isSelected && styles.tagChipActive]}
							onPress={() => setSelectedTag(tag)}
						>
							<Text style={[styles.tagChipText, isSelected && styles.tagChipTextActive]}>{tag}</Text>
						</Pressable>
					)
				})}
			</ScrollView>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{filteredNotes.length > 0 ? (
					filteredNotes.map((note) => (
						<Pressable key={note.id} style={styles.noteCard} onPress={() => setActiveNote(note)}>
							<View style={styles.noteCardTop}>
								<Text style={styles.noteTitle} numberOfLines={1}>
									{note.title}
								</Text>
								<Text style={styles.noteDate}>
									{new Date(note.updatedAt).toLocaleDateString('en-US', {
										month: 'short',
										day: 'numeric'
									})}
								</Text>
							</View>
							<Text style={styles.noteSnippet} numberOfLines={3}>
								{note.content}
							</Text>

							<View style={styles.cardActionsRow}>
								<Pressable
									style={styles.makeCardsBtn}
									onPress={(e) => {
										e.stopPropagation()
										handleGenerateCardsFromNote(note)
									}}
								>
									<Ionicons name="sparkles-outline" size={14} color={colors.primary} />
									<Text style={styles.makeCardsBtnText}>Generate Cards</Text>
								</Pressable>

								<Pressable
									style={styles.trashBtn}
									onPress={(e) => {
										e.stopPropagation()
										handleDeleteNote(note.id, note.title)
									}}
								>
									<Ionicons name="trash-outline" size={16} color={colors.inkSoft} />
								</Pressable>
							</View>
						</Pressable>
					))
				) : (
					<EmptyState
						icon="book-outline"
						title={searchQuery ? 'No matching notes found' : 'Notes Library is Empty'}
						description={
							searchQuery
								? `No study notes matched "${searchQuery}". Try a different keyword or subject.`
								: 'Capture your thoughts, formulas, and textbook takeaways after every focus session.'
						}
						actionLabel="Capture New Note"
						onAction={() => setIsCreatingNote(true)}
					/>
				)}
			</ScrollView>

			{/* Full Note View Modal */}
			{activeNote && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setActiveNote(null)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle} numberOfLines={1}>
									{activeNote.title}
								</Text>
								<Pressable onPress={() => setActiveNote(null)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={colors.ink} />
								</Pressable>
							</View>
							<ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 360 }}>
								<Text style={styles.modalFullContent}>{activeNote.content}</Text>
							</ScrollView>
							<View style={styles.modalFooter}>
								<Pressable
									style={styles.footerActionBtn}
									onPress={() => {
										handleGenerateCardsFromNote(activeNote)
										setActiveNote(null)
									}}
								>
									<Ionicons name="sparkles" size={16} color={colors.ink} />
									<Text style={styles.footerActionBtnText}>Make Flashcard Deck</Text>
								</Pressable>
							</View>
						</View>
					</View>
				</Modal>
			)}

			{/* Create Note Modal */}
			{isCreatingNote && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setIsCreatingNote(false)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>New Study Capture</Text>
								<Pressable onPress={() => setIsCreatingNote(false)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={colors.ink} />
								</Pressable>
							</View>
							<TextInput
								style={styles.createTitleInput}
								placeholder="Topic or subject title"
								placeholderTextColor={colors.inkSoft}
								value={newTitle}
								onChangeText={setNewTitle}
							/>
							<TextInput
								style={styles.createContentInput}
								placeholder="Enter key ideas, definitions, mistakes to avoid, formulas..."
								placeholderTextColor={colors.inkSoft}
								value={newContent}
								onChangeText={setNewContent}
								multiline
								textAlignVertical="top"
							/>
							<View style={styles.createActionsRow}>
								<Pressable style={styles.saveOnlyBtn} onPress={() => handleSaveNewNote(false)}>
									<Text style={styles.saveOnlyBtnText}>Save Note Only</Text>
								</Pressable>
								<Pressable style={styles.saveAndCardsBtn} onPress={() => handleSaveNewNote(true)}>
									<Ionicons name="sparkles" size={14} color={colors.ink} />
									<Text style={styles.saveAndCardsBtnText}>Save + Make Cards</Text>
								</Pressable>
							</View>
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
	headerTitle: {
		...workspaceHeading,
		fontSize: 26,
		lineHeight: 32
	},
	headerSubtitle: {
		fontSize: 12,
		color: colors.inkSoft,
		marginTop: 2
	},
	addBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.surfaceRaised,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	searchBarWrap: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 16,
		marginHorizontal: 20,
		paddingHorizontal: 14,
		height: 48,
		marginVertical: 8,
		...shadows.soft
	},
	searchInput: {
		flex: 1,
		fontSize: 14,
		color: colors.ink
	},
	tagScrollContent: {
		paddingHorizontal: 20,
		gap: 8,
		paddingVertical: 8
	},
	tagChip: {
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 14,
		paddingVertical: 8,
		borderRadius: 12
	},
	tagChipActive: {
		backgroundColor: colors.primarySoft,
		borderColor: colors.primary
	},
	tagChipText: {
		fontSize: 12,
		fontWeight: '700',
		color: colors.inkSoft
	},
	tagChipTextActive: {
		color: colors.ink,
		fontWeight: '800'
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 10,
		paddingBottom: 48,
		gap: 12
	},
	noteCard: {
		backgroundColor: colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 16,
		...shadows.soft
	},
	noteCardTop: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 6
	},
	noteTitle: {
		fontSize: 16,
		fontWeight: '800',
		color: colors.ink,
		flex: 1,
		marginRight: 8
	},
	noteDate: {
		fontSize: 11,
		fontWeight: '700',
		color: colors.primary
	},
	noteSnippet: {
		fontSize: 13,
		lineHeight: 20,
		color: colors.inkSoft,
		marginBottom: 12
	},
	cardActionsRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		borderTopWidth: 1,
		borderTopColor: colors.border,
		paddingTop: 10
	},
	makeCardsBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: colors.surfaceSoft,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 10
	},
	makeCardsBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: colors.ink
	},
	trashBtn: {
		padding: 6
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(23,17,14,0.7)',
		justifyContent: 'flex-end'
	},
	modalCard: {
		backgroundColor: colors.surface,
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		padding: 24,
		maxHeight: '85%',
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
		color: colors.ink,
		flex: 1
	},
	closeBtn: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	modalFullContent: {
		fontSize: 14,
		lineHeight: 22,
		color: colors.inkSoft
	},
	modalFooter: {
		marginTop: 16
	},
	footerActionBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: colors.surfaceRaised,
		paddingVertical: 14,
		borderRadius: 16
	},
	footerActionBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.ink
	},
	createTitleInput: {
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: colors.ink,
		marginBottom: 10
	},
	createContentInput: {
		minHeight: 140,
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 16,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: colors.ink,
		marginBottom: 14
	},
	createActionsRow: {
		flexDirection: 'row',
		gap: 10
	},
	saveOnlyBtn: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		paddingVertical: 13
	},
	saveOnlyBtnText: {
		fontSize: 13,
		fontWeight: '700',
		color: colors.ink
	},
	saveAndCardsBtn: {
		flex: 1.2,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: colors.surfaceRaised,
		borderRadius: 14,
		paddingVertical: 13
	},
	saveAndCardsBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: colors.ink
	}
})
