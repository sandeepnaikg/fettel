import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { workspaceColors as colors, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme'
import { useAppContext, type Task } from '@/context/AppContext'
import { WorkspaceAppearance, WorkspaceBackdrop } from '@/components/workspace-appearance'
import { HeaderNavButton } from '@/components/header-nav-button'
import { EmptyState } from '@/components/empty-state'
import { studyDateKey } from '@/lib/study-dates'

const TIME_SLOTS = [
	'08:00 AM',
	'09:00 AM',
	'09:30 AM',
	'11:00 AM',
	'01:00 PM',
	'02:30 PM',
	'04:00 PM',
	'06:00 PM',
	'08:00 PM'
]

const DEFAULT_TIME = '09:00 AM'

function timeOrder(time: string) {
	const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(time.trim())
	if (!match) return Infinity
	const hours = Number(match[1])
	const minutes = Number(match[2])
	const period = match[3]?.toUpperCase()
	if (minutes > 59 || (period ? hours < 1 || hours > 12 : hours > 23)) return Infinity
	return (period ? hours % 12 + (period === 'PM' ? 12 : 0) : hours) * 60 + minutes
}

export default function PlannerScreen() {
	const {
		tasks,
		editTask,
		deleteTask,
		toggleTaskCompletion,
		setActiveTaskId,
		setNuclearMode,
		toggleSubtaskCompletion,
		addSubtask
	} = useAppContext()

	const [viewMode, setViewMode] = useState<'day' | 'week'>('day')
	const [selectedDayIndex, setSelectedDayIndex] = useState(() => (new Date().getDay() + 6) % 7)
	const [activeDetailTask, setActiveDetailTask] = useState<Task | null>(null)
	const [newSubtaskTitle, setNewSubtaskTitle] = useState('')

	// Task Edit State
	const [editTitle, setEditTitle] = useState('')
	const [editDuration, setEditDuration] = useState(25)
	const [editScheduledTime, setEditScheduledTime] = useState(DEFAULT_TIME)
	const [editSubject, setEditSubject] = useState('')
	const [scheduleError, setScheduleError] = useState('')

	const today = new Date()
	const todayKey = studyDateKey(today)
	const monday = new Date(today)
	monday.setDate(today.getDate() - (today.getDay() + 6) % 7)
	const week = Array.from({ length: 7 }, (_, index) => {
		const day = new Date(monday)
		day.setDate(monday.getDate() + index)
		return day
	})
	const selectedDate = viewMode === 'day' ? today : week[selectedDayIndex]
	const selectedDateKey = studyDateKey(selectedDate)
	const selectedTasks = tasks.filter((task) => (task.dueDate || todayKey) === selectedDateKey)
	const slots = [...new Set([...TIME_SLOTS, ...selectedTasks.map((task) => task.scheduledTime?.trim() || DEFAULT_TIME)])]
		.sort((first, second) => timeOrder(first) - timeOrder(second))

	const addScheduledTask = (scheduledTime?: string) => {
		router.push({ pathname: '/modal', params: { dueDate: selectedDateKey, ...(scheduledTime ? { scheduledTime } : {}) } })
	}

	const openTaskDetails = (task: Task) => {
		setActiveDetailTask(task)
		setEditTitle(task.title)
		setEditDuration(task.durationMinutes)
		setEditScheduledTime(task.scheduledTime || DEFAULT_TIME)
		setEditSubject(task.subject || 'General Study')
		setNewSubtaskTitle('')
		setScheduleError('')
	}

	const handleSaveTaskDetails = () => {
		if (!activeDetailTask) return
		const scheduledTime = editScheduledTime.trim() || DEFAULT_TIME
		if (!Number.isFinite(timeOrder(scheduledTime))) {
			setScheduleError('Enter a time such as 9:30 AM or 14:30.')
			return
		}
		editTask(activeDetailTask.id, editTitle, activeDetailTask.priority, editDuration, {
			subject: editSubject,
			scheduledTime,
			dueDate: activeDetailTask.dueDate
		})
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
		<WorkspaceAppearance.Provider value={true}>
			<SafeAreaView style={styles.container}>
				<WorkspaceBackdrop />
				<View style={styles.header}>
					<HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
					<View style={styles.titleWrap}>
						<Text accessibilityRole="header" style={styles.headerTitle}>Study planner</Text>
						<Text style={styles.headerSubtitle}>
							{pendingCount} planned • {completedCount} completed
						</Text>
					</View>
					<Pressable accessibilityRole="button" accessibilityLabel="Add a planned task" onPress={() => addScheduledTask()} style={styles.addBtn}>
						<Ionicons name="add" size={22} color={colors.onAction} />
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
							color={viewMode === 'day' ? colors.ink : colors.inkSoft}
						/>
						<Text style={[styles.segmentText, viewMode === 'day' && styles.segmentTextActive]}>Today</Text>
					</Pressable>
					<Pressable
						style={[styles.segmentBtn, viewMode === 'week' && styles.segmentBtnActive]}
						onPress={() => setViewMode('week')}
					>
						<Ionicons
							name="calendar-outline"
							size={16}
							color={viewMode === 'week' ? colors.ink : colors.inkSoft}
						/>
						<Text style={[styles.segmentText, viewMode === 'week' && styles.segmentTextActive]}>This week</Text>
					</Pressable>
				</View>

				<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
					{viewMode === 'day' ? (
						<>
							{/* Day timeline view */}
							<View style={styles.timelineContainer}>
								{slots.map((slot, index) => {
									const slotTasks = selectedTasks.filter((task) => (task.scheduledTime?.trim() || DEFAULT_TIME) === slot)
									return (
										<View key={slot} style={styles.timelineRow}>
											<View style={styles.timeColumn}>
												<Text style={styles.timeLabel}>{slot}</Text>
												{index < slots.length - 1 && <View style={styles.timeConnector} />}
											</View>

											<View style={styles.slotContent}>
												{slotTasks.length > 0 ? (
													slotTasks.map((t) => (
														<Pressable
															key={t.id}
															style={[styles.taskItem, t.isCompleted && styles.taskItemDone]}
															onPress={() => openTaskDetails(t)}
															accessibilityRole="button"
															accessibilityLabel={`Open ${t.title}`}
														>
															<Pressable
																onPress={() => toggleTaskCompletion(t.id)}
																style={styles.taskCheck}
															>
																<Ionicons
																	name={t.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
																	size={20}
																	color={t.isCompleted ? colors.primary : colors.inkSoft}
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
															<Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
														</Pressable>
													))
												) : (
													<Pressable
														style={styles.emptySlotPress}
														accessibilityRole="button"
														onPress={() => addScheduledTask(slot)}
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
								{week.map((day, idx) => {
									const isSelected = selectedDayIndex === idx
									return (
										<Pressable
											key={studyDateKey(day)}
											accessibilityRole="button"
											accessibilityState={{ selected: isSelected }}
											accessibilityLabel={day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
											style={[styles.dayPill, isSelected && styles.dayPillActive]}
											onPress={() => setSelectedDayIndex(idx)}
										>
											<Text style={[styles.dayPillText, isSelected && styles.dayPillTextActive]}>
												{day.toLocaleDateString(undefined, { weekday: 'short' })}
											</Text>
											<Text style={[styles.dayPillDate, isSelected && styles.dayPillDateActive]}>
												{day.getDate()}
											</Text>
										</Pressable>
									)
								})}
							</View>

							<Text style={styles.weekSectionTitle}>
								{selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
							</Text>

							{selectedTasks.length > 0 ? (
								selectedTasks.map((t) => (
									<Pressable
										key={t.id}
										style={[styles.taskItem, t.isCompleted && styles.taskItemDone]}
										onPress={() => openTaskDetails(t)}
										accessibilityRole="button"
										accessibilityLabel={`Open ${t.title}`}
									>
										<Pressable onPress={() => toggleTaskCompletion(t.id)} style={styles.taskCheck}>
											<Ionicons
												name={t.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
												size={20}
												color={t.isCompleted ? colors.primary : colors.inkSoft}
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
										<Ionicons name="create-outline" size={18} color={colors.inkSoft} />
									</Pressable>
								))
							) : (
								<EmptyState
									icon="calendar-outline"
									title="No tasks scheduled"
									description="Add a study block to this day."
									actionLabel="Add a task"
									onAction={() => addScheduledTask()}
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
										<Ionicons name="close" size={20} color={colors.ink} />
									</Pressable>
								</View>

								<ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
									<Text style={styles.detailLabel}>Task Title</Text>
									<TextInput
										style={styles.detailInput}
										value={editTitle}
										onChangeText={setEditTitle}
										placeholder="Task title"
										accessibilityLabel="Task title"
										placeholderTextColor={colors.inkSoft}
									/>

									<View style={styles.twoColRow}>
										<View style={{ flex: 1 }}>
											<Text style={styles.detailLabel}>Subject</Text>
											<TextInput
												style={styles.detailInput}
												value={editSubject}
												onChangeText={setEditSubject}
												placeholder="e.g. Polity, Math"
												placeholderTextColor={colors.inkSoft}
											/>
										</View>
										<View style={{ flex: 1 }}>
											<Text style={styles.detailLabel}>Scheduled Time</Text>
											<TextInput
												style={styles.detailInput}
												value={editScheduledTime}
												onChangeText={(value) => {
													setEditScheduledTime(value)
													setScheduleError('')
												}}
												placeholder="09:30 AM"
												accessibilityLabel="Scheduled time"
												placeholderTextColor={colors.inkSoft}
											/>
										</View>
									</View>
									{scheduleError ? <Text accessibilityLiveRegion="polite" style={styles.scheduleError}>{scheduleError}</Text> : null}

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
													color={st.completed ? colors.primary : colors.inkSoft}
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
											placeholderTextColor={colors.inkSoft}
											onSubmitEditing={handleAddSubtask}
										/>
										<Pressable style={styles.addSubtaskBtn} onPress={handleAddSubtask}>
											<Ionicons name="add" size={18} color={colors.onAction} />
										</Pressable>
									</View>
								</ScrollView>

								<View style={styles.detailFooter}>
									<Pressable
										style={styles.startFocusBtn}
										onPress={() => handleStartFocus(activeDetailTask)}
									>
										<Ionicons name="flash" size={16} color={colors.onAction} />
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
		</WorkspaceAppearance.Provider>
	)
}

const styles = StyleSheet.create({
	scheduleError: { color: colors.danger, fontSize: 12, marginTop: 4 },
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
	headerTitle: { ...workspaceHeading, fontSize: 26, lineHeight: 33 },
	headerSubtitle: {
		fontSize: 12,
		color: colors.inkSoft,
		marginTop: 2
	},
	addBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.action,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	segmentedRow: {
		flexDirection: 'row',
		marginHorizontal: 20,
		marginVertical: 10,
		backgroundColor: colors.surfaceSoft,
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
		backgroundColor: colors.surface,
		...shadows.soft
	},
	segmentText: {
		fontSize: 13,
		fontWeight: '700',
		color: colors.inkSoft
	},
	segmentTextActive: {
		color: colors.ink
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
		color: colors.inkSoft
	},
	timeConnector: {
		width: 2,
		height: 40,
		backgroundColor: colors.border,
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
		backgroundColor: colors.surface,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 12,
		...shadows.soft
	},
	taskItemDone: {
		opacity: 0.65,
		backgroundColor: colors.surfaceSoft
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
		color: colors.ink
	},
	taskTitleDone: {
		textDecorationLine: 'line-through',
		color: colors.inkSoft
	},
	taskMeta: {
		fontSize: 11,
		color: colors.inkSoft,
		marginTop: 2
	},
	emptySlotPress: {
		borderWidth: 1,
		borderColor: colors.border,
		borderStyle: 'dashed',
		borderRadius: 14,
		paddingVertical: 10,
		paddingHorizontal: 12,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: colors.surface
	},
	emptySlotText: {
		fontSize: 12,
		color: colors.inkSoft,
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
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		marginHorizontal: 3
	},
	dayPillActive: {
		backgroundColor: colors.primarySoft,
		borderColor: colors.primary
	},
	dayPillText: {
		fontSize: 11,
		fontWeight: '700',
		color: colors.inkSoft
	},
	dayPillTextActive: {
		color: colors.ink
	},
	dayPillDate: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.ink,
		marginTop: 2
	},
	dayPillDateActive: {
		color: colors.ink
	},
	weekSectionTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.ink,
		marginBottom: 12
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(23,17,14,0.76)',
		justifyContent: 'flex-end'
	},
	detailCard: {
		backgroundColor: colors.surface,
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
	detailLabel: {
		fontSize: 12,
		fontWeight: '800',
		color: colors.inkSoft,
		textTransform: 'uppercase',
		letterSpacing: 0.8,
		marginBottom: 6
	},
	detailInput: {
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		paddingHorizontal: 12,
		paddingVertical: 10,
		fontSize: 14,
		color: colors.ink,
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
		borderBottomColor: colors.border
	},
	subtaskText: {
		fontSize: 13,
		color: colors.ink,
		flex: 1
	},
	subtaskTextDone: {
		textDecorationLine: 'line-through',
		color: colors.inkSoft
	},
	noSubtaskNote: {
		fontSize: 13,
		color: colors.inkSoft,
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
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 12,
		paddingHorizontal: 12,
		paddingVertical: 8,
		fontSize: 13,
		color: colors.ink
	},
	addSubtaskBtn: {
		width: 36,
		height: 36,
		borderRadius: 12,
		backgroundColor: colors.action,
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
		backgroundColor: colors.action,
		borderRadius: 16,
		paddingVertical: 14
	},
	startFocusBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.onAction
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
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		paddingVertical: 12
	},
	saveChangesBtnText: {
		fontSize: 14,
		fontWeight: '700',
		color: colors.ink
	}
})
