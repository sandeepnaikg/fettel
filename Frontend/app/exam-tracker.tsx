import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function ExamTrackerScreen() {
	const { examTracker, updateExamInfo, addExamSubject, toggleChapterCompletion, addChapter } = useAppContext()

	const [isAddingSubject, setIsAddingSubject] = useState(false)
	const [newSubjectName, setNewSubjectName] = useState('')
	const [newChapterName, setNewChapterName] = useState('')
	const [activeSubjectIdForChapter, setActiveSubjectIdForChapter] = useState<string | null>(null)

	// Calculate Countdown
	const targetDate = new Date(examTracker.examDate).getTime()
	const now = Date.now()
	const daysRemaining = Math.max(0, Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24)))

	// Total Syllabus Stats
	const totalChapters = examTracker.subjects.reduce((sum, s) => sum + s.chapters.length, 0)
	const completedChapters = examTracker.subjects.reduce(
		(sum, s) => sum + s.chapters.filter((c) => c.completed).length,
		0
	)
	const overallProgress = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0

	const handleCreateSubject = () => {
		if (!newSubjectName.trim()) return
		addExamSubject(newSubjectName.trim())
		setNewSubjectName('')
		setIsAddingSubject(false)
	}

	const handleCreateChapter = (subjectId: string) => {
		if (!newChapterName.trim()) return
		addChapter(subjectId, newChapterName.trim())
		setNewChapterName('')
		setActiveSubjectIdForChapter(null)
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Exam & Syllabus Tracker</Text>
				<Pressable style={styles.addBtn} onPress={() => setIsAddingSubject(true)}>
					<Ionicons name="add" size={22} color={brand.colors.ink} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Exam Countdown Card */}
				<View style={styles.countdownCard}>
					<View style={styles.countdownHeader}>
						<View style={styles.clockIconWrap}>
							<Ionicons name="alarm-outline" size={20} color={brand.colors.primary} />
						</View>
						<View style={styles.countdownTitles}>
							<Text style={styles.examNameText} numberOfLines={1}>
								{examTracker.examName}
							</Text>
							<Text style={styles.targetScoreText}>Target: {examTracker.targetScore}</Text>
						</View>
					</View>

					<View style={styles.countdownDigitsRow}>
						<View style={styles.digitBox}>
							<Text style={styles.digitNumber}>{daysRemaining}</Text>
							<Text style={styles.digitLabel}>DAYS LEFT</Text>
						</View>
						<View style={styles.digitDivider}>
							<Text style={styles.dividerColon}>:</Text>
						</View>
						<View style={styles.digitBox}>
							<Text style={styles.digitNumber}>{overallProgress}%</Text>
							<Text style={styles.digitLabel}>SYLLABUS DONE</Text>
						</View>
					</View>

					<View style={styles.overallTrack}>
						<View style={[styles.overallFill, { width: `${overallProgress}%` }]} />
					</View>
					<Text style={styles.overallCountText}>
						{completedChapters} of {totalChapters} chapters mastered
					</Text>
				</View>

				{/* Subjects & Chapter Checklists */}
				<Text style={styles.sectionHeader}>Syllabus Modules ({examTracker.subjects.length})</Text>

				{examTracker.subjects.map((subject) => {
					const totalSubjChapters = subject.chapters.length
					const completedSubj = subject.chapters.filter((c) => c.completed).length
					const subjProgress = totalSubjChapters > 0 ? Math.round((completedSubj / totalSubjChapters) * 100) : 0

					return (
						<View key={subject.id} style={styles.subjectCard}>
							<View style={styles.subjectTopRow}>
								<View style={styles.subjectIcon}>
									<Ionicons name="book-outline" size={18} color={brand.colors.primary} />
								</View>
								<View style={styles.subjectMeta}>
									<Text style={styles.subjectTitle}>{subject.name}</Text>
									<Text style={styles.subjectStats}>
										{completedSubj}/{totalSubjChapters} Completed ({subjProgress}%)
									</Text>
								</View>
								<Pressable
									style={styles.addChapterIconBtn}
									onPress={() => setActiveSubjectIdForChapter(subject.id)}
								>
									<Ionicons name="add-circle-outline" size={22} color={brand.colors.primary} />
								</Pressable>
							</View>

							<View style={styles.subjectTrack}>
								<View style={[styles.subjectFill, { width: `${subjProgress}%` }]} />
							</View>

							{/* Chapter Checklist */}
							<View style={styles.chaptersList}>
								{subject.chapters.map((chapter) => (
									<Pressable
										key={chapter.id}
										style={styles.chapterRow}
										onPress={() => toggleChapterCompletion(subject.id, chapter.id)}
									>
										<Ionicons
											name={chapter.completed ? 'checkmark-circle' : 'ellipse-outline'}
											size={20}
											color={chapter.completed ? brand.colors.primary : brand.colors.inkSoft}
										/>
										<Text style={[styles.chapterTitle, chapter.completed && styles.chapterTitleDone]}>
											{chapter.title}
										</Text>
									</Pressable>
								))}
							</View>

							{/* Add Chapter Inline Input */}
							{activeSubjectIdForChapter === subject.id && (
								<View style={styles.newChapterInputRow}>
									<TextInput
										style={styles.newChapterInput}
										placeholder="New chapter or topic name..."
										placeholderTextColor={brand.colors.inkSoft}
										value={newChapterName}
										onChangeText={setNewChapterName}
										autoFocus
										onSubmitEditing={() => handleCreateChapter(subject.id)}
									/>
									<Pressable
										style={styles.newChapterSaveBtn}
										onPress={() => handleCreateChapter(subject.id)}
									>
										<Ionicons name="checkmark" size={16} color={brand.colors.ink} />
									</Pressable>
									<Pressable
										style={styles.newChapterCancelBtn}
										onPress={() => setActiveSubjectIdForChapter(null)}
									>
										<Ionicons name="close" size={16} color={brand.colors.inkSoft} />
									</Pressable>
								</View>
							)}
						</View>
					)
				})}
			</ScrollView>

			{/* Add Subject Modal */}
			{isAddingSubject && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setIsAddingSubject(false)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>Add Syllabus Subject</Text>
								<Pressable onPress={() => setIsAddingSubject(false)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={brand.colors.ink} />
								</Pressable>
							</View>
							<TextInput
								style={styles.subjectTextInput}
								placeholder="e.g. Organic Chemistry, Microeconomics, Constitutional Law"
								placeholderTextColor={brand.colors.inkSoft}
								value={newSubjectName}
								onChangeText={setNewSubjectName}
								autoFocus
							/>
							<Pressable style={styles.saveSubjectBtn} onPress={handleCreateSubject}>
								<Text style={styles.saveSubjectBtnText}>Add Subject Module</Text>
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
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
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
	countdownCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		...shadows.soft
	},
	countdownHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		marginBottom: 16
	},
	clockIconWrap: {
		width: 42,
		height: 42,
		borderRadius: 21,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	countdownTitles: {
		flex: 1
	},
	examNameText: {
		fontSize: 17,
		fontWeight: '900',
		color: brand.colors.ink
	},
	targetScoreText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.primary,
		marginTop: 2
	},
	countdownDigitsRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
		marginVertical: 12
	},
	digitBox: {
		alignItems: 'center',
		backgroundColor: brand.colors.canvas,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingVertical: 12,
		paddingHorizontal: 20,
		minWidth: 110
	},
	digitNumber: {
		fontSize: 32,
		fontWeight: '900',
		color: brand.colors.ink
	},
	digitLabel: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		letterSpacing: 1,
		marginTop: 4
	},
	digitDivider: {
		alignItems: 'center'
	},
	dividerColon: {
		fontSize: 24,
		fontWeight: '900',
		color: brand.colors.inkSoft
	},
	overallTrack: {
		height: 8,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 4,
		overflow: 'hidden',
		marginTop: 14
	},
	overallFill: {
		height: '100%',
		backgroundColor: brand.colors.primary,
		borderRadius: 4
	},
	overallCountText: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		fontWeight: '600',
		textAlign: 'center',
		marginTop: 8
	},
	sectionHeader: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginTop: 4,
		marginBottom: 2
	},
	subjectCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	subjectTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		marginBottom: 10
	},
	subjectIcon: {
		width: 36,
		height: 36,
		borderRadius: 12,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	subjectMeta: {
		flex: 1
	},
	subjectTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	subjectStats: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	addChapterIconBtn: {
		padding: 4
	},
	subjectTrack: {
		height: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 3,
		overflow: 'hidden',
		marginBottom: 12
	},
	subjectFill: {
		height: '100%',
		backgroundColor: brand.colors.primary
	},
	chaptersList: {
		gap: 8
	},
	chapterRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingVertical: 6,
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border
	},
	chapterTitle: {
		fontSize: 13,
		color: brand.colors.ink,
		flex: 1
	},
	chapterTitleDone: {
		textDecorationLine: 'line-through',
		color: brand.colors.inkSoft
	},
	newChapterInputRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginTop: 10
	},
	newChapterInput: {
		flex: 1,
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 12,
		paddingHorizontal: 12,
		paddingVertical: 8,
		fontSize: 13,
		color: brand.colors.ink
	},
	newChapterSaveBtn: {
		width: 34,
		height: 34,
		borderRadius: 10,
		backgroundColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center'
	},
	newChapterCancelBtn: {
		width: 34,
		height: 34,
		borderRadius: 10,
		backgroundColor: brand.colors.canvas,
		alignItems: 'center',
		justifyContent: 'center'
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
	subjectTextInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: brand.colors.ink,
		marginBottom: 16
	},
	saveSubjectBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		justifyContent: 'center'
	},
	saveSubjectBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
