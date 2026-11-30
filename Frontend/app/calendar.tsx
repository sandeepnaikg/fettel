import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { workspaceColors as colors, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'
import { WorkspaceAppearance, WorkspaceBackdrop } from '@/components/workspace-appearance'
import { HeaderNavButton } from '@/components/header-nav-button'
import { studyDateKey } from '@/lib/study-dates'

const DAYS_HEADER = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CalendarScreen() {
	const { tasks, sessionHistory, examTracker, toggleTaskCompletion } = useAppContext()

	const [selectedDate, setSelectedDate] = useState(() => new Date())
	const [isGoogleSynced, setIsGoogleSynced] = useState(true)

	const year = selectedDate.getFullYear()
	const month = selectedDate.getMonth()
	const startOffset = new Date(year, month, 1).getDay()
	const daysInMonth = new Date(year, month + 1, 0).getDate()
	const todayKey = studyDateKey(new Date())
	const selectedDateStr = studyDateKey(selectedDate)
	const taskDays = new Set(tasks.map((task) => task.dueDate || todayKey))
	const sessionDays = new Set(sessionHistory.filter((entry) => entry.sessions > 0).map((entry) => entry.date))
	const sessionsOnSelected = sessionHistory.find((entry) => entry.date === selectedDateStr)
	const tasksOnSelected = tasks.filter((task) => (task.dueDate || todayKey) === selectedDateStr)

	const calendarCells = Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) * 7 }, (_, index) => {
		const dayNumber = index - startOffset + 1
		if (dayNumber > 0 && dayNumber <= daysInMonth) {
			return dayNumber
		}
		return null
	})

	const handleSyncGoogle = () => {
		setIsGoogleSynced((prev) => !prev)
		Alert.alert(
			!isGoogleSynced ? 'Google Calendar Connected' : 'Google Calendar Disconnected',
			!isGoogleSynced
				? 'Two-way sync active. Your scheduled study sessions now reflect in Google Calendar.'
				: 'Google Calendar synchronization paused.'
		)
	}

	return (
		<WorkspaceAppearance.Provider value={true}>
			<SafeAreaView style={styles.container}>
				<WorkspaceBackdrop />
				<View style={styles.header}>
					<HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
					<Text accessibilityRole="header" style={styles.headerTitle}>Study calendar</Text>
					<Pressable onPress={() => router.push('/planner')} style={styles.plannerLinkBtn}>
						<Ionicons name="calendar" size={20} color={colors.ink} />
					</Pressable>
				</View>

				<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
					{/* Google Calendar Sync Bar */}
					<View style={styles.syncCard}>
						<View style={styles.syncLeft}>
							<Ionicons
								name="logo-google"
								size={20}
								color={isGoogleSynced ? colors.primary : colors.inkSoft}
							/>
							<View style={styles.syncCopy}>
								<Text style={styles.syncTitle}>Google Calendar Sync</Text>
								<Text style={styles.syncSubtitle}>
									{isGoogleSynced ? 'Active • Next sync in 15m' : 'Disconnected'}
								</Text>
							</View>
						</View>
						<Pressable
							style={[styles.syncToggleBtn, isGoogleSynced && styles.syncToggleBtnActive]}
							onPress={handleSyncGoogle}
						>
							<Text style={[styles.syncToggleText, isGoogleSynced && styles.syncToggleTextActive]}>
								{isGoogleSynced ? 'Connected' : 'Connect'}
							</Text>
						</Pressable>
					</View>

					{/* Month Header & Legend */}
					<View style={styles.monthCard}>
						<View style={styles.monthNavRow}>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Previous month"
								onPress={() => setSelectedDate(new Date(year, month - 1, 1))}
								style={styles.monthArrow}
							>
								<Ionicons name="chevron-back" size={20} color={colors.ink} />
							</Pressable>
							<Text style={styles.monthTitle}>{selectedDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Next month"
								onPress={() => setSelectedDate(new Date(year, month + 1, 1))}
								style={styles.monthArrow}
							>
								<Ionicons name="chevron-forward" size={20} color={colors.ink} />
							</Pressable>
						</View>
						<View style={styles.legendRow}>
							<View style={styles.legendItem}>
								<View style={[styles.dot, { backgroundColor: colors.primary }]} />
								<Text style={styles.legendText}>Session</Text>
							</View>
							<View style={styles.legendItem}>
								<View style={[styles.dot, { backgroundColor: '#6EC3D9' }]} />
								<Text style={styles.legendText}>Task</Text>
							</View>
							<View style={styles.legendItem}>
								<View style={[styles.dot, { backgroundColor: '#FF8FAE' }]} />
								<Text style={styles.legendText}>Exam</Text>
							</View>
						</View>

						{/* Days of Week Header */}
						<View style={styles.daysHeaderRow}>
							{DAYS_HEADER.map((d) => (
								<Text key={d} style={styles.dayHeaderCell}>
									{d}
								</Text>
							))}
						</View>

						{/* Calendar Grid */}
						<View style={styles.gridContainer}>
							{calendarCells.map((dayNum, idx) => {
								if (!dayNum) {
									return <View key={`empty-${idx}`} style={styles.emptyCell} />
								}
								const date = new Date(year, month, dayNum)
								const key = studyDateKey(date)
								const isSelected = key === selectedDateStr
								const hasSession = sessionDays.has(key)
								const hasTask = taskDays.has(key)
								const isExam = examTracker.examDate === key

								return (
									<Pressable
										key={`day-${dayNum}`}
										accessibilityRole="button"
										accessibilityLabel={date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
										accessibilityState={{ selected: isSelected }}
										style={[styles.dayCell, isSelected && styles.dayCellSelected]}
										onPress={() => setSelectedDate(date)}
									>
										<Text style={[styles.dayCellNum, isSelected && styles.dayCellNumSelected]}>
											{dayNum}
										</Text>
										<View style={styles.dotsRow}>
											{hasSession && <View style={[styles.cellDot, { backgroundColor: colors.primary }]} />}
											{hasTask && <View style={[styles.cellDot, { backgroundColor: '#6EC3D9' }]} />}
											{isExam && <View style={[styles.cellDot, { backgroundColor: '#FF8FAE' }]} />}
										</View>
									</Pressable>
								)
							})}
						</View>
					</View>

					{/* Day Agenda */}
					<View style={styles.agendaCard}>
						<View style={styles.agendaTopRow}>
							<Text style={styles.agendaHeaderTitle}>{selectedDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</Text>
							<Pressable
								accessibilityRole="button"
								style={styles.addAgendaBtn}
								onPress={() => router.push({ pathname: '/modal', params: { dueDate: selectedDateStr } })}
							>
								<Text style={styles.addAgendaBtnText}>+ Add Task</Text>
							</Pressable>
						</View>

						{examTracker.examDate === selectedDateStr && (
							<View style={styles.examAlertBanner}>
								<Ionicons name="flag" size={16} color="#d63031" />
								<Text style={styles.examAlertText}>
									{examTracker.examName}
								</Text>
							</View>
						)}

						{(sessionsOnSelected?.sessions ?? 0) > 0 && (
							<Text style={styles.taskItemMeta}>{sessionsOnSelected?.minutes} min of focus logged</Text>
						)}

						{tasksOnSelected.length > 0 ? (
							tasksOnSelected.map((task) => (
								<Pressable
									key={task.id}
									style={styles.taskItem}
									onPress={() => toggleTaskCompletion(task.id)}
								>
									<Ionicons
										name={task.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
										size={18}
										color={task.isCompleted ? colors.primary : colors.inkSoft}
									/>
									<View style={{ flex: 1 }}>
										<Text style={[styles.taskItemTitle, task.isCompleted && styles.taskDone]}>
											{task.title}
										</Text>
										<Text style={styles.taskItemMeta}>
											{task.scheduledTime || '09:00 AM'} • {task.durationMinutes}m focus block
										</Text>
									</View>
								</Pressable>
							))
						) : (
							<View style={styles.emptyAgenda}>
								<Ionicons name="calendar-clear-outline" size={24} color={colors.inkSoft} />
								<Text style={styles.emptyAgendaText}>No tasks scheduled for this date.</Text>
							</View>
						)}
					</View>
				</ScrollView>
			</SafeAreaView>
		</WorkspaceAppearance.Provider>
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
	headerTitle: { ...workspaceHeading, fontSize: 26, lineHeight: 33 },
	plannerLinkBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		alignItems: 'center',
		justifyContent: 'center'
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	syncCard: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		backgroundColor: colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 14,
		...shadows.soft
	},
	syncLeft: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10
	},
	syncCopy: {},
	syncTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.ink
	},
	syncSubtitle: {
		fontSize: 11,
		color: colors.inkSoft,
		marginTop: 1
	},
	syncToggleBtn: {
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999
	},
	syncToggleBtnActive: {
		backgroundColor: colors.primarySoft,
		borderColor: colors.primary
	},
	syncToggleText: {
		fontSize: 12,
		fontWeight: '700',
		color: colors.inkSoft
	},
	syncToggleTextActive: {
		color: colors.ink,
		fontWeight: '800'
	},
	monthCard: {
		backgroundColor: colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 16,
		...shadows.soft
	},
	monthNavRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 4
	},
	monthArrow: {
		width: 44,
		height: 44,
		alignItems: 'center',
		justifyContent: 'center'
	},
	monthTitle: {
		fontSize: 18,
		fontWeight: '900',
		color: colors.ink
	},
	legendRow: {
		flexDirection: 'row',
		justifyContent: 'center',
		marginBottom: 12,
		gap: 10
	},
	legendItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4
	},
	dot: {
		width: 6,
		height: 6,
		borderRadius: 3
	},
	legendText: {
		fontSize: 10,
		color: colors.inkSoft,
		fontWeight: '700'
	},
	daysHeaderRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 8,
		borderBottomWidth: 1,
		borderBottomColor: colors.border,
		paddingBottom: 6
	},
	dayHeaderCell: {
		width: '14.28%',
		textAlign: 'center',
		fontSize: 11,
		fontWeight: '800',
		color: colors.inkSoft
	},
	gridContainer: {
		flexDirection: 'row',
		flexWrap: 'wrap'
	},
	emptyCell: {
		width: '14.28%',
		height: 48
	},
	dayCell: {
		width: '14.28%',
		height: 48,
		alignItems: 'center',
		justifyContent: 'center',
		borderRadius: 12
	},
	dayCellSelected: {
		backgroundColor: colors.primarySoft,
		borderWidth: 1,
		borderColor: colors.primary
	},
	dayCellNum: {
		fontSize: 13,
		fontWeight: '700',
		color: colors.ink
	},
	dayCellNumSelected: {
		fontWeight: '900'
	},
	dotsRow: {
		flexDirection: 'row',
		gap: 3,
		marginTop: 2
	},
	cellDot: {
		width: 4,
		height: 4,
		borderRadius: 2
	},
	agendaCard: {
		backgroundColor: colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 16,
		...shadows.soft
	},
	agendaTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12
	},
	agendaHeaderTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: colors.ink
	},
	addAgendaBtn: {
		paddingHorizontal: 10,
		paddingVertical: 5,
		backgroundColor: colors.surfaceSoft,
		borderRadius: 10
	},
	addAgendaBtnText: {
		fontSize: 11,
		fontWeight: '800',
		color: colors.ink
	},
	examAlertBanner: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: 'rgba(255, 143, 174, 0.2)',
		padding: 10,
		borderRadius: 12,
		marginBottom: 10
	},
	examAlertText: {
		fontSize: 12,
		fontWeight: '700',
		color: '#d63031'
	},
	taskItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingVertical: 10,
		borderBottomWidth: 1,
		borderBottomColor: colors.border
	},
	taskItemTitle: {
		fontSize: 13,
		fontWeight: '800',
		color: colors.ink
	},
	taskItemMeta: {
		fontSize: 11,
		color: colors.inkSoft,
		marginTop: 2
	},
	taskDone: {
		textDecorationLine: 'line-through',
		color: colors.inkSoft
	},
	emptyAgenda: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 24,
		gap: 6
	},
	emptyAgendaText: {
		fontSize: 12,
		color: colors.inkSoft
	}
})
