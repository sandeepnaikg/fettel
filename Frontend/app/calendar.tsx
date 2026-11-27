import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

const DAYS_HEADER = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CalendarScreen() {
	const { tasks, sessionHistory, examTracker, addTask, toggleTaskCompletion } = useAppContext()

	const [selectedDay, setSelectedDay] = useState(23)
	const [isGoogleSynced, setIsGoogleSynced] = useState(true)

	// Build a 35-cell calendar grid for October 2026 (starts on Thursday = index 4)
	const startOffset = 4
	const daysInMonth = 31

	const calendarCells = Array.from({ length: 35 }, (_, index) => {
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

	const selectedDateStr = `2026-10-${String(selectedDay).padStart(2, '0')}`
	const sessionsOnSelected = sessionHistory.filter((s) => s.date === selectedDateStr)
	const tasksOnSelected = tasks.filter((t) => (t.dueDate || '2026-10-23') === selectedDateStr)

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Monthly Study Calendar</Text>
				<Pressable onPress={() => router.push('/planner')} style={styles.plannerLinkBtn}>
					<Ionicons name="calendar" size={20} color={brand.colors.ink} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Google Calendar Sync Bar */}
				<View style={styles.syncCard}>
					<View style={styles.syncLeft}>
						<Ionicons
							name="logo-google"
							size={20}
							color={isGoogleSynced ? brand.colors.primary : brand.colors.inkSoft}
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
						<Text style={styles.monthTitle}>October 2026</Text>
						<View style={styles.legendRow}>
							<View style={styles.legendItem}>
								<View style={[styles.dot, { backgroundColor: brand.colors.primary }]} />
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
							const isSelected = selectedDay === dayNum
							const hasSession = dayNum >= 18 && dayNum <= 24 // Active streak week
							const hasTask = dayNum % 2 === 0
							const isExam = dayNum === 28

							return (
								<Pressable
									key={`day-${dayNum}`}
									style={[styles.dayCell, isSelected && styles.dayCellSelected]}
									onPress={() => setSelectedDay(dayNum)}
								>
									<Text style={[styles.dayCellNum, isSelected && styles.dayCellNumSelected]}>
										{dayNum}
									</Text>
									<View style={styles.dotsRow}>
										{hasSession && <View style={[styles.cellDot, { backgroundColor: brand.colors.primary }]} />}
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
						<Text style={styles.agendaHeaderTitle}>Agenda for October {selectedDay}</Text>
						<Pressable
							style={styles.addAgendaBtn}
							onPress={() => {
								addTask(`Study sprint for Oct ${selectedDay}`, 'High Priority', 45, {
									dueDate: selectedDateStr
								})
							}}
						>
							<Text style={styles.addAgendaBtnText}>+ Add Task</Text>
						</Pressable>
					</View>

					{selectedDay === 28 && (
						<View style={styles.examAlertBanner}>
							<Ionicons name="flag" size={16} color="#d63031" />
							<Text style={styles.examAlertText}>
								Milestone: {examTracker.examName} Mock Assessment
							</Text>
						</View>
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
									color={task.isCompleted ? brand.colors.primary : brand.colors.inkSoft}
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
							<Ionicons name="calendar-clear-outline" size={24} color={brand.colors.inkSoft} />
							<Text style={styles.emptyAgendaText}>No scheduled items for this date.</Text>
						</View>
					)}
				</View>
			</ScrollView>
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
	plannerLinkBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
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
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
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
		color: brand.colors.ink
	},
	syncSubtitle: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 1
	},
	syncToggleBtn: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999
	},
	syncToggleBtnActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: brand.colors.primary
	},
	syncToggleText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	syncToggleTextActive: {
		color: brand.colors.ink,
		fontWeight: '800'
	},
	monthCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	monthNavRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12
	},
	monthTitle: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink
	},
	legendRow: {
		flexDirection: 'row',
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
		color: brand.colors.inkSoft,
		fontWeight: '700'
	},
	daysHeaderRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 8,
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border,
		paddingBottom: 6
	},
	dayHeaderCell: {
		width: '14.28%',
		textAlign: 'center',
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.inkSoft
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
		backgroundColor: brand.colors.primarySoft,
		borderWidth: 1,
		borderColor: brand.colors.primary
	},
	dayCellNum: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.ink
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
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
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
		color: brand.colors.ink
	},
	addAgendaBtn: {
		paddingHorizontal: 10,
		paddingVertical: 5,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 10
	},
	addAgendaBtnText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.ink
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
		borderBottomColor: brand.colors.border
	},
	taskItemTitle: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	taskItemMeta: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	taskDone: {
		textDecorationLine: 'line-through',
		color: brand.colors.inkSoft
	},
	emptyAgenda: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 24,
		gap: 6
	},
	emptyAgendaText: {
		fontSize: 12,
		color: brand.colors.inkSoft
	}
})
