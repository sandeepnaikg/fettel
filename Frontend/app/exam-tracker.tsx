import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { workspaceColors as colors, workspaceContent, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { HeaderNavButton } from '@/components/header-nav-button'
import { examBoards, type ExamBoard } from '@/constants/learning'
import { daysUntilStudyDate } from '@/lib/study-dates'

export default function ExamTrackerScreen() {
	const { examTracker, updateExamInfo, addExamSubject, toggleChapterCompletion, addChapter } = useAppContext()

	const [isAddingSubject, setIsAddingSubject] = useState(false)
	const [newSubjectName, setNewSubjectName] = useState('')
	const [newChapterName, setNewChapterName] = useState('')
	const [activeSubjectIdForChapter, setActiveSubjectIdForChapter] = useState<string | null>(null)
	const [edit, setEdit] = useState<{ name: string; date: string; goal: string; board?: ExamBoard } | null>(null)
	const [error, setError] = useState('')

	// Calculate Countdown
	const [today] = useState(() => new Date())
	const daysRemaining = daysUntilStudyDate(examTracker.examDate, today) ?? '—'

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

	const openEdit = () => {
		setError('')
		setEdit({ name: examTracker.examName, date: examTracker.examDate.split('-').reverse().join('/'), goal: examTracker.targetScore, board: examTracker.examBoard })
	}
	const saveExam = () => {
		if (!edit || !edit.name.trim()) return
		const trimmed = edit.date.trim()
		const parts = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
		const iso = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : ''
		const parsed = new Date(`${iso}T12:00:00Z`)
		if (trimmed && (!iso || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso)) {
			setError('Enter a valid date in DD/MM/YYYY format.')
			return
		}
		updateExamInfo(edit.name.trim(), iso, edit.goal.trim(), edit.board)
		setEdit(null)
	}

	return (
		<SafeAreaView style={styles.container}>
			<WorkspaceBackdrop />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
				<Text style={styles.headerTitle}>Exam & Syllabus Tracker</Text>
				<Pressable style={styles.addBtn} onPress={() => setIsAddingSubject(true)}>
					<Ionicons name="add" size={22} color={colors.onAction} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Exam Countdown Card */}
				<View style={styles.countdownCard}>
					<View style={styles.countdownHeader}>
						<View style={styles.clockIconWrap}>
							<Ionicons name="alarm-outline" size={20} color={colors.primary} />
						</View>
						<View style={styles.countdownTitles}>
							<Text style={styles.examNameText} numberOfLines={1}>
								{examTracker.examName}
							</Text>
						<Text style={styles.targetScoreText}>
							{[examTracker.examBoard, examTracker.targetScore && `Target grade ${examTracker.targetScore}`].filter(Boolean).join(' · ') || 'Set a date and target grade'}
						</Text>
						</View>
					<Pressable style={styles.addBtn} accessibilityRole="button" accessibilityLabel="Edit exam details" onPress={openEdit}>
						<Ionicons name="create-outline" size={21} color={colors.onAction} />
					</Pressable>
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
			<Pressable accessibilityRole="button" style={styles.saveSubjectBtn} onPress={() => router.push('/past-paper')}>
				<Text style={styles.saveSubjectBtnText}>Practise a past paper</Text>
			</Pressable>
			<Text style={styles.sectionHeader}>Syllabus topics ({examTracker.subjects.length})</Text>

				{examTracker.subjects.map((subject) => {
					const totalSubjChapters = subject.chapters.length
					const completedSubj = subject.chapters.filter((c) => c.completed).length
					const subjProgress = totalSubjChapters > 0 ? Math.round((completedSubj / totalSubjChapters) * 100) : 0

					return (
						<View key={subject.id} style={styles.subjectCard}>
							<View style={styles.subjectTopRow}>
								<View style={styles.subjectIcon}>
									<Ionicons name="book-outline" size={18} color={colors.primary} />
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
									<Ionicons name="add-circle-outline" size={22} color={colors.primary} />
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
											color={chapter.completed ? colors.primary : colors.inkSoft}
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
										placeholderTextColor={colors.inkSoft}
										value={newChapterName}
										onChangeText={setNewChapterName}
										autoFocus
										onSubmitEditing={() => handleCreateChapter(subject.id)}
									/>
									<Pressable
										style={styles.newChapterSaveBtn}
										onPress={() => handleCreateChapter(subject.id)}
									>
										<Ionicons name="checkmark" size={16} color={colors.ink} />
									</Pressable>
									<Pressable
										style={styles.newChapterCancelBtn}
										onPress={() => setActiveSubjectIdForChapter(null)}
									>
										<Ionicons name="close" size={16} color={colors.inkSoft} />
									</Pressable>
								</View>
							)}
						</View>
					)
				})}
			</ScrollView>

			<Modal visible={!!edit} transparent animationType="fade" onRequestClose={() => setEdit(null)}>
				{edit && (
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>Exam details</Text>
								<Pressable accessibilityRole="button" accessibilityLabel="Cancel" style={styles.closeBtn} onPress={() => setEdit(null)}>
									<Ionicons name="close" size={20} color={colors.ink} />
								</Pressable>
							</View>
							<TextInput accessibilityLabel="Exam name" placeholder="Exam name" placeholderTextColor={colors.inkSoft}
								style={styles.subjectTextInput} value={edit.name} onChangeText={(name) => setEdit({ ...edit, name })} />
							<TextInput accessibilityLabel="Exam date" placeholder="DD/MM/YYYY" placeholderTextColor={colors.inkSoft}
								style={styles.subjectTextInput} value={edit.date} onChangeText={(date) => setEdit({ ...edit, date })} />
							<TextInput accessibilityLabel="Target grade" placeholder="Target grade (optional)" placeholderTextColor={colors.inkSoft}
								style={styles.subjectTextInput} value={edit.goal} onChangeText={(goal) => setEdit({ ...edit, goal })} />
							<Text style={styles.boardLabel}>Exam board</Text>
							<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.boards}>
								{examBoards.map((board) => (
									<Pressable key={board} accessibilityRole="button" accessibilityState={{ selected: edit.board === board }}
										style={[styles.board, edit.board === board && styles.boardSelected]}
										onPress={() => setEdit({ ...edit, board: edit.board === board ? undefined : board })}>
										<Text style={[styles.boardLabel, edit.board === board && styles.boardTextSelected]}>{board}</Text>
									</Pressable>
								))}
							</ScrollView>
							{!!error && <Text accessibilityLiveRegion="polite" style={styles.targetScoreText}>{error}</Text>}
							<Pressable accessibilityRole="button" style={styles.saveSubjectBtn} onPress={saveExam} disabled={!edit.name.trim()}>
								<Text style={styles.saveSubjectBtnText}>Save exam</Text>
							</Pressable>
						</View>
					</View>
				)}
			</Modal>

			{/* Add Subject Modal */}
			{isAddingSubject && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setIsAddingSubject(false)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>Add Syllabus Subject</Text>
								<Pressable onPress={() => setIsAddingSubject(false)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={colors.ink} />
								</Pressable>
							</View>
							<TextInput
								style={styles.subjectTextInput}
								placeholder="e.g. Organic Chemistry, Microeconomics, Constitutional Law"
								placeholderTextColor={colors.inkSoft}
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
	boards: { gap: 6, paddingVertical: 8 },
	board: { minHeight: 44, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: colors.surfaceSoft },
	boardSelected: { backgroundColor: colors.action },
	boardLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
	boardTextSelected: { color: colors.onAction },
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
	headerTitle: { ...workspaceHeading, fontSize: 28, lineHeight: 35 },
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
	countdownCard: {
		backgroundColor: colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: colors.border,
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
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	countdownTitles: {
		flex: 1
	},
	examNameText: {
		fontSize: 17,
		fontWeight: '900',
		color: colors.ink
	},
	targetScoreText: {
		fontSize: 12,
		fontWeight: '700',
		color: colors.primary,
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
		backgroundColor: colors.canvas,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: colors.border,
		paddingVertical: 12,
		paddingHorizontal: 20,
		minWidth: 110
	},
	digitNumber: {
		fontSize: 32,
		fontWeight: '900',
		color: colors.ink
	},
	digitLabel: {
		fontSize: 10,
		fontWeight: '800',
		color: colors.inkSoft,
		letterSpacing: 1,
		marginTop: 4
	},
	digitDivider: {
		alignItems: 'center'
	},
	dividerColon: {
		fontSize: 24,
		fontWeight: '900',
		color: colors.inkSoft
	},
	overallTrack: {
		height: 8,
		backgroundColor: colors.surfaceSoft,
		borderRadius: 4,
		overflow: 'hidden',
		marginTop: 14
	},
	overallFill: {
		height: '100%',
		backgroundColor: colors.primary,
		borderRadius: 4
	},
	overallCountText: {
		fontSize: 12,
		color: colors.inkSoft,
		fontWeight: '600',
		textAlign: 'center',
		marginTop: 8
	},
	sectionHeader: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.ink,
		marginTop: 4,
		marginBottom: 2
	},
	subjectCard: {
		backgroundColor: colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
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
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	subjectMeta: {
		flex: 1
	},
	subjectTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: colors.ink
	},
	subjectStats: {
		fontSize: 11,
		color: colors.inkSoft,
		marginTop: 2
	},
	addChapterIconBtn: {
		padding: 4
	},
	subjectTrack: {
		height: 6,
		backgroundColor: colors.surfaceSoft,
		borderRadius: 3,
		overflow: 'hidden',
		marginBottom: 12
	},
	subjectFill: {
		height: '100%',
		backgroundColor: colors.primary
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
		borderBottomColor: colors.border
	},
	chapterTitle: {
		fontSize: 13,
		color: colors.ink,
		flex: 1
	},
	chapterTitleDone: {
		textDecorationLine: 'line-through',
		color: colors.inkSoft
	},
	newChapterInputRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginTop: 10
	},
	newChapterInput: {
		flex: 1,
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 12,
		paddingHorizontal: 12,
		paddingVertical: 8,
		fontSize: 13,
		color: colors.ink
	},
	newChapterSaveBtn: {
		width: 34,
		height: 34,
		borderRadius: 10,
		backgroundColor: colors.primary,
		alignItems: 'center',
		justifyContent: 'center'
	},
	newChapterCancelBtn: {
		width: 34,
		height: 34,
		borderRadius: 10,
		backgroundColor: colors.canvas,
		alignItems: 'center',
		justifyContent: 'center'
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
	subjectTextInput: {
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: colors.ink,
		marginBottom: 16
	},
	saveSubjectBtn: {
		backgroundColor: colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		justifyContent: 'center'
	},
	saveSubjectBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.onAction
	}
})
