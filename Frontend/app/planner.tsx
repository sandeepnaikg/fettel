import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext, Task } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'
import { EmptyState } from '@/components/empty-state'

const TIME_SLOTS = [
	'08:00 AM',
	'09:30 AM',
	'11:00 AM',
	'01:00 PM',
	'02:30 PM',
	'04:00 PM',
	'06:00 PM',
	'08:00 PM'
]

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function PlannerScreen() {
	const {
		tasks,
		addTask,
		editTask,
		deleteTask,
		toggleTaskCompletion,
		setActiveTaskId,
		setNuclearMode,
		toggleSubtaskCompletion,
		addSubtask,
		setTaskSchedule
	} = useAppContext()

	const [viewMode, setViewMode] = useState<'day' | 'week'>('day')
	const [selectedDayIndex, setSelectedDayIndex] = useState(2) // e.g. Wednesday
	const [activeDetailTask, setActiveDetailTask] = useState<Task | null>(null)
	const [newSubtaskTitle, setNewSubtaskTitle] = useState('')

	// Task Edit State
	const [editTitle, setEditTitle] = useState('')
	const [editDuration, setEditDuration] = useState(25)
	const [editScheduledTime, setEditScheduledTime] = useState('09:30 AM')
	const [editSubject, setEditSubject] = useState('')

	const openTaskDetails = (task: Task) => {
		setActiveDetailTask(task)
		setEditTitle(task.title)
		setEditDuration(task.durationMinutes)
		setEditScheduledTime(task.scheduledTime || '09:30 AM')
		setEditSubject(task.subject || 'General Study')
		setNewSubtaskTitle('')
	}

	const handleSaveTaskDetails = () => {
		if (!activeDetailTask) return
		editTask(activeDetailTask.id, editTitle, activeDetailTask.priority, editDuration, {
			subject: editSubject,
			scheduledTime: editScheduledTime,
			dueDate: activeDetailTask.dueDate
		})
		setTaskSchedule(activeDetailTask.id, activeDetailTask.dueDate, editScheduledTime, editSubject)
		setActiveDetailTask(null)
	}

	const handleAddSubtask = () => {
		if (!activeDetailTask || !newSubtaskTitle.trim()) return
		addSubtask(activeDetailTask.id, newSubtaskTitle.trim())
		// Refresh local active task subtasks
		setActiveDetailTask((prev) => {
			if (!prev) return null
			const updatedSubtasks = [
				...(prev.subtasks || []),
				{ id: `st-${Date.now()}`, title: newSubtaskTitle.trim(), completed: false }
			]
			return { ...prev, subtasks: updatedSubtasks }
		})
		setNewSubtaskTitle('')
	}

	const handleStartFocus = (task: Task) => {
		setActiveDetailTask(null)
		setActiveTaskId(task.id)
		setNuclearMode(true)
		router.push('/pomodoro')
	}

	const completedCount = tasks.filter((t) => t.isCompleted).length
	const pendingCount = tasks.filter((t) => !t.isCompleted).length

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<View style={styles.titleWrap}>
					<Text style={styles.headerTitle}>Study Timeline & Planner</Text>
					<Text style={styles.headerSubtitle}>
						{pendingCount} planned • {completedCount} completed
					</Text>
				</View>
				<Pressable onPress={() => router.push('/modal')} style={styles.addBtn}>
					<Ionicons name="add" size={22} color={brand.colors.ink} />
				</Pressable>
			</View>

			{/* Day / Week Switcher */}
			<View style={styles.segmentedRow}>
				<Pressable
					style={[styles.segmentBtn, viewMode === 'day' && styles.segmentBtnActive]}
					onPress={() => setViewMode('day')}
				>
					<Ionicons
						name="today-outline"
						size={16}
						color={viewMode === 'day' ? brand.colors.ink : brand.colors.inkSoft}
					/>
					<Text style={[styles.segmentText, viewMode === 'day' && styles.segmentTextActive]}>Day Timeline</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, viewMode === 'week' && styles.segmentBtnActive]}
					onPress={() => setViewMode('week')}
				>
					<Ionicons
						name="calendar-outline"
						size={16}
						color={viewMode === 'week' ? brand.colors.ink : brand.colors.inkSoft}
					/>
					<Text style={[styles.segmentText, viewMode === 'week' && styles.segmentTextActive]}>Week Matrix</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{viewMode === 'day' ? (
					<>
						{/* Day timeline view */}
						<View style={styles.timelineContainer}>
							{TIME_SLOTS.map((slot, index) => {
								const slotTasks = tasks.filter((t) => (t.scheduledTime || '09:30 AM') === slot)
								return (
									<View key={slot} style={styles.timelineRow}>
										<View style={styles.timeColumn}>
											<Text style={styles.timeLabel}>{slot}</Text>
											{index < TIME_SLOTS.length - 1 && <View style={styles.timeConnector} />}
										</View>

										<View style={styles.slotContent}>
											{slotTasks.length > 0 ? (
												slotTasks.map((t) => (
													<Pressable
														key={t.id}
														style={[styles.taskItem, t.isCompleted && styles.taskItemDone]}
														onPress={() => openTaskDetails(t)}
													>
														<Pressable
															onPress={() => toggleTaskCompletion(t.id)}
															style={styles.taskCheck}
														>
															<Ionicons
																name={t.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
																size={20}
																color={t.isCompleted ? brand.colors.primary : brand.colors.inkSoft}
															/>
														</Pressable>
														<View style={styles.taskInfo}>
															<Text
																style={[styles.taskTitle, t.isCompleted && styles.taskTitleDone]}
																numberOfLines={1}
															>
																{t.title}
															</Text>
															<Text style={styles.taskMeta}>
																{t.subject || 'General'} • {t.durationMinutes}m •{' '}
																{t.subtasks?.length ? `${t.subtasks.filter((s) => s.completed).length}/${t.subtasks.length} subtasks` : t.priority}
															</Text>
														</View>
														<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
													</Pressable>
												))
											) : (
												<Pressable
													style={styles.emptySlotPress}
													onPress={() => {
														addTask(`Study block at ${slot}`, 'Medium Priority', 25, {
															scheduledTime: slot
														})
													}}
												>
													<Text style={styles.emptySlotText}>+ Add task for {slot}</Text>
												</Pressable>
											)}
										</View>
									</View>
								)
							})}
						</View>
					</>
				) : (
					<>
						{/* Week View */}
						<View style={styles.weekPillsRow}>
							{DAYS_OF_WEEK.map((day, idx) => {
								const isSelected = selectedDayIndex === idx
								return (
									<Pressable
										key={day}
										style={[styles.dayPill, isSelected && styles.dayPillActive]}
										onPress={() => setSelectedDayIndex(idx)}
									>
										<Text style={[styles.dayPillText, isSelected && styles.dayPillTextActive]}>{day}</Text>
										<Text style={[styles.dayPillDate, isSelected && styles.dayPillDateActive]}>
											{20 + idx}
										</Text>
									</Pressable>
								)
							})}
						</View>

						<Text style={styles.weekSectionTitle}>
							Scheduled for {DAYS_OF_WEEK[selectedDayIndex]} ({tasks.length} Total)
						</Text>

						{tasks.length > 0 ? (
							tasks.map((t) => (
								<Pressable
									key={t.id}
									style={[styles.taskItem, t.isCompleted && styles.taskItemDone]}
									onPress={() => openTaskDetails(t)}
								>
									<Pressable onPress={() => toggleTaskCompletion(t.id)} style={styles.taskCheck}>
										<Ionicons
											name={t.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
											size={20}
											color={t.isCompleted ? brand.colors.primary : brand.colors.inkSoft}
										/>
									</Pressable>
									<View style={styles.taskInfo}>
										<Text style={[styles.taskTitle, t.isCompleted && styles.taskTitleDone]} numberOfLines={1}>
											{t.title}
										</Text>
										<Text style={styles.taskMeta}>
											{t.scheduledTime || '09:00 AM'} • {t.durationMinutes}m • {t.priority}
										</Text>
									</View>
									<Ionicons name="create-outline" size={18} color={brand.colors.inkSoft} />
								</Pressable>
							))
						) : (
							<EmptyState
								icon="calendar-outline"
								title="No Tasks for this Day"
								description="Plan your week ahead by scheduling study blocks into each day."
								actionLabel="Create Block"
								onAction={() => router.push('/modal')}
							/>
						)}
					</>
				)}
			</ScrollView>

			{/* Task Detail Modal */}
			{activeDetailTask && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setActiveDetailTask(null)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.detailCard}>
							<View style={styles.detailHeader}>
								<Text style={styles.detailHeaderTitle}>Task Details & Subtasks</Text>
								<Pressable onPress={() => setActiveDetailTask(null)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={brand.colors.ink} />
								</Pressable>
							</View>

							<ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
								<Text style={styles.detailLabel}>Task Title</Text>
								<TextInput
									style={styles.detailInput}
									value={editTitle}
									onChangeText={setEditTitle}
									placeholder="Task title"
									placeholderTextColor={brand.colors.inkSoft}
								/>

								<View style={styles.twoColRow}>
									<View style={{ flex: 1 }}>
										<Text style={styles.detailLabel}>Subject</Text>
										<TextInput
											style={styles.detailInput}
											value={editSubject}
											onChangeText={setEditSubject}
											placeholder="e.g. Polity, Math"
											placeholderTextColor={brand.colors.inkSoft}
										/>
									</View>
									<View style={{ flex: 1 }}>
										<Text style={styles.detailLabel}>Scheduled Time</Text>
										<TextInput
											style={styles.detailInput}
											value={editScheduledTime}
											onChangeText={setEditScheduledTime}
											placeholder="09:30 AM"
											placeholderTextColor={brand.colors.inkSoft}
										/>
									</View>
								</View>

								{/* Subtasks Section */}
								<Text style={[styles.detailLabel, { marginTop: 10 }]}>
									Subtasks Breakdown ({activeDetailTask.subtasks?.length || 0})
								</Text>

								{activeDetailTask.subtasks && activeDetailTask.subtasks.length > 0 ? (
									activeDetailTask.subtasks.map((st) => (
										<Pressable
											key={st.id}
											style={styles.subtaskRow}
											onPress={() => {
												toggleSubtaskCompletion(activeDetailTask.id, st.id)
												setActiveDetailTask((prev) => {
													if (!prev || !prev.subtasks) return prev
													return {
														...prev,
														subtasks: prev.subtasks.map((item) =>
															item.id === st.id ? { ...item, completed: !item.completed } : item
														)
													}
												})
											}}
										>
											<Ionicons
												name={st.completed ? 'checkbox' : 'square-outline'}
												size={18}
												color={st.completed ? brand.colors.primary : brand.colors.inkSoft}
											/>
											<Text style={[styles.subtaskText, st.completed && styles.subtaskTextDone]}>
												{st.title}
											</Text>
										</Pressable>
									))
								) : (
									<Text style={styles.noSubtaskNote}>No subtasks yet. Break this task into easy steps.</Text>
								)}

								<View style={styles.addSubtaskRow}>
									<TextInput
										style={styles.addSubtaskInput}
										value={newSubtaskTitle}
										onChangeText={setNewSubtaskTitle}
										placeholder="Add new subtask..."
										placeholderTextColor={brand.colors.inkSoft}
										onSubmitEditing={handleAddSubtask}
									/>
									<Pressable style={styles.addSubtaskBtn} onPress={handleAddSubtask}>
										<Ionicons name="add" size={18} color={brand.colors.ink} />
									</Pressable>
								</View>
							</ScrollView>

							<View style={styles.detailFooter}>
								<Pressable
									style={styles.startFocusBtn}
									onPress={() => handleStartFocus(activeDetailTask)}
								>
									<Ionicons name="flash" size={16} color={brand.colors.ink} />
									<Text style={styles.startFocusBtnText}>Start Focus Block</Text>
								</Pressable>

								<View style={styles.detailFooterActions}>
									<Pressable
										style={styles.deleteTaskBtn}
										onPress={() => {
											deleteTask(activeDetailTask.id)
											setActiveDetailTask(null)
										}}
									>
										<Ionicons name="trash-outline" size={18} color="#e74c3c" />
									</Pressable>
									<Pressable style={styles.saveChangesBtn} onPress={handleSaveTaskDetails}>
										<Text style={styles.saveChangesBtnText}>Save Changes</Text>
									</Pressable>
								</View>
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
	segmentedRow: {
		flexDirection: 'row',
		marginHorizontal: 20,
		marginVertical: 10,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 999,
		padding: 4
	},
	segmentBtn: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		paddingVertical: 9,
		borderRadius: 999
	},
	segmentBtnActive: {
		backgroundColor: brand.colors.surface,
		...shadows.soft
	},
	segmentText: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	segmentTextActive: {
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48
	},
	timelineContainer: {
		gap: 12
	},
	timelineRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 12
	},
	timeColumn: {
		width: 72,
		alignItems: 'center'
	},
	timeLabel: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.inkSoft
	},
	timeConnector: {
		width: 2,
		height: 40,
		backgroundColor: brand.colors.border,
		marginTop: 6
	},
	slotContent: {
		flex: 1,
		gap: 8
	},
	taskItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		backgroundColor: brand.colors.surface,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 12,
		...shadows.soft
	},
	taskItemDone: {
		opacity: 0.65,
		backgroundColor: brand.colors.surfaceSoft
	},
	taskCheck: {
		padding: 2
	},
	taskInfo: {
		flex: 1
	},
	taskTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	taskTitleDone: {
		textDecorationLine: 'line-through',
		color: brand.colors.inkSoft
	},
	taskMeta: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	emptySlotPress: {
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderStyle: 'dashed',
		borderRadius: 14,
		paddingVertical: 10,
		paddingHorizontal: 12,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(255,255,255,0.4)'
	},
	emptySlotText: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		fontWeight: '600'
	},
	weekPillsRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 16
	},
	dayPill: {
		flex: 1,
		alignItems: 'center',
		paddingVertical: 10,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		marginHorizontal: 3
	},
	dayPillActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: brand.colors.primary
	},
	dayPillText: {
		fontSize: 11,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	dayPillTextActive: {
		color: brand.colors.ink
	},
	dayPillDate: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginTop: 2
	},
	dayPillDateActive: {
		color: brand.colors.ink
	},
	weekSectionTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 12
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(10,25,20,0.6)',
		justifyContent: 'flex-end'
	},
	detailCard: {
		backgroundColor: brand.colors.surface,
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		padding: 24,
		maxHeight: '85%',
		...shadows.card
	},
	detailHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16
	},
	detailHeaderTitle: {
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
	detailLabel: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		textTransform: 'uppercase',
		letterSpacing: 0.8,
		marginBottom: 6
	},
	detailInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 12,
		paddingVertical: 10,
		fontSize: 14,
		color: brand.colors.ink,
		marginBottom: 12
	},
	twoColRow: {
		flexDirection: 'row',
		gap: 10
	},
	subtaskRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingVertical: 8,
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border
	},
	subtaskText: {
		fontSize: 13,
		color: brand.colors.ink,
		flex: 1
	},
	subtaskTextDone: {
		textDecorationLine: 'line-through',
		color: brand.colors.inkSoft
	},
	noSubtaskNote: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		fontStyle: 'italic',
		marginVertical: 6
	},
	addSubtaskRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginTop: 10,
		marginBottom: 14
	},
	addSubtaskInput: {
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
	addSubtaskBtn: {
		width: 36,
		height: 36,
		borderRadius: 12,
		backgroundColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center'
	},
	detailFooter: {
		marginTop: 12,
		gap: 10
	},
	startFocusBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.primary,
		borderRadius: 16,
		paddingVertical: 14
	},
	startFocusBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	detailFooterActions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10
	},
	deleteTaskBtn: {
		width: 46,
		height: 46,
		borderRadius: 14,
		backgroundColor: 'rgba(231,76,60,0.1)',
		alignItems: 'center',
		justifyContent: 'center'
	},
	saveChangesBtn: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingVertical: 12
	},
	saveChangesBtnText: {
		fontSize: 14,
		fontWeight: '700',
		color: brand.colors.ink
	}
})
