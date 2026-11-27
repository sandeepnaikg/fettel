import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

interface Student {
	id: string
	name: string
	exam: string
	todayFocusHours: string
	weeklyHours: string
	streak: number
	tasksDone: number
	distractionsBlocked: number
	complianceRating: string
}

const STUDENTS: Student[] = [
	{
		id: 's1',
		name: 'Alex Rivera',
		exam: 'UPSC Civil Services Prelims',
		todayFocusHours: '4.2h',
		weeklyHours: '28.5h',
		streak: 7,
		tasksDone: 18,
		distractionsBlocked: 68,
		complianceRating: '96% Excellent'
	},
	{
		id: 's2',
		name: 'Jordan Hayes',
		exam: 'MCAT Medical Boards',
		todayFocusHours: '3.1h',
		weeklyHours: '22.0h',
		streak: 4,
		tasksDone: 14,
		distractionsBlocked: 42,
		complianceRating: '88% On Track'
	},
	{
		id: 's3',
		name: 'Maya Patel',
		exam: 'JEE Advanced STEM',
		todayFocusHours: '5.5h',
		weeklyHours: '34.2h',
		streak: 12,
		tasksDone: 24,
		distractionsBlocked: 85,
		complianceRating: '99% Elite'
	}
]

export default function MentorDashboardScreen() {
	const [selectedStudent, setSelectedStudent] = useState<Student>(STUDENTS[0])
	const [mentorNote, setMentorNote] = useState('')

	const handleSendNote = () => {
		if (!mentorNote.trim()) return
		Alert.alert('Encouragement Sent! 💌', `Your feedback was delivered to ${selectedStudent.name}.`)
		setMentorNote('')
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Mentor / Parent View</Text>
				<View style={styles.readOnlyBadge}>
					<Text style={styles.readOnlyText}>READ-ONLY</Text>
				</View>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Student Switcher */}
				<Text style={styles.sectionHeader}>Supervised Students</Text>
				<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.studentPills}>
					{STUDENTS.map((st) => {
						const isSelected = selectedStudent.id === st.id
						return (
							<Pressable
								key={st.id}
								style={[styles.studentPill, isSelected && styles.studentPillActive]}
								onPress={() => setSelectedStudent(st)}
							>
								<View style={[styles.studentAvatar, isSelected && styles.studentAvatarActive]}>
									<Text style={[styles.studentAvatarText, isSelected && styles.studentAvatarTextActive]}>
										{st.name.slice(0, 2)}
									</Text>
								</View>
								<View>
									<Text style={[styles.studentPillName, isSelected && styles.studentPillNameActive]}>
										{st.name}
									</Text>
									<Text style={styles.studentPillExam}>{st.exam.split(' ')[0]}</Text>
								</View>
							</Pressable>
						)
					})}
				</ScrollView>

				{/* Student Progress Overview */}
				<View style={styles.overviewCard}>
					<View style={styles.overviewHeader}>
						<View>
							<Text style={styles.studentFullName}>{selectedStudent.name}</Text>
							<Text style={styles.studentExamTarget}>{selectedStudent.exam}</Text>
						</View>
						<View style={styles.compliancePill}>
							<Text style={styles.complianceText}>{selectedStudent.complianceRating}</Text>
						</View>
					</View>

					<View style={styles.metricGrid}>
						<View style={styles.metricItem}>
							<Text style={styles.metricValue}>{selectedStudent.todayFocusHours}</Text>
							<Text style={styles.metricLabel}>TODAY FOCUS</Text>
						</View>
						<View style={styles.metricItem}>
							<Text style={styles.metricValue}>{selectedStudent.weeklyHours}</Text>
							<Text style={styles.metricLabel}>THIS WEEK</Text>
						</View>
						<View style={styles.metricItem}>
							<Text style={styles.metricValue}>🔥 {selectedStudent.streak}d</Text>
							<Text style={styles.metricLabel}>STREAK</Text>
						</View>
						<View style={styles.metricItem}>
							<Text style={styles.metricValue}>{selectedStudent.distractionsBlocked}</Text>
							<Text style={styles.metricLabel}>SHIELD BLOCKS</Text>
						</View>
					</View>
				</View>

				{/* Group & Cohort Summary */}
				<View style={styles.card}>
					<View style={styles.cardHeader}>
						<Ionicons name="bar-chart-outline" size={18} color={brand.colors.primary} />
						<Text style={styles.cardTitle}>Cohort Performance Report</Text>
					</View>
					<Text style={styles.cohortBody}>
						Group average focus is 28.2 hours this week with 94.3% syllabus adherence. Distraction shield interventions prevented an estimated 16.4 hours of non-study screen time across the cohort.
					</Text>
				</View>

				{/* Send Mentor Encouragement */}
				<View style={styles.card}>
					<Text style={styles.cardTitle}>Send Mentor Encouragement / Note</Text>
					<Text style={styles.cardDesc}>
						Directly message {selectedStudent.name} with constructive feedback or praise for their discipline:
					</Text>

					<TextInput
						style={styles.noteInput}
						placeholder="e.g. Outstanding consistency on Polity revision this week. Keep the momentum high!"
						placeholderTextColor={brand.colors.inkSoft}
						value={mentorNote}
						onChangeText={setMentorNote}
						multiline
						numberOfLines={3}
					/>

					<Pressable style={styles.sendNoteBtn} onPress={handleSendNote}>
						<Ionicons name="paper-plane-outline" size={16} color={brand.colors.ink} />
						<Text style={styles.sendNoteBtnText}>Send Encouragement Note</Text>
					</Pressable>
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
	readOnlyBadge: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 6
	},
	readOnlyText: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.primary,
		letterSpacing: 0.5
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	sectionHeader: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 4
	},
	studentPills: {
		gap: 10,
		paddingBottom: 4
	},
	studentPill: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 14,
		paddingVertical: 10,
		borderRadius: 16
	},
	studentPillActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: brand.colors.primary
	},
	studentAvatar: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	studentAvatarActive: {
		backgroundColor: brand.colors.surface
	},
	studentAvatarText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.primary
	},
	studentAvatarTextActive: {
		color: brand.colors.ink
	},
	studentPillName: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	studentPillNameActive: {
		color: brand.colors.ink
	},
	studentPillExam: {
		fontSize: 11,
		color: brand.colors.inkSoft
	},
	overviewCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		...shadows.soft
	},
	overviewHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		marginBottom: 16
	},
	studentFullName: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink
	},
	studentExamTarget: {
		fontSize: 12,
		color: brand.colors.primary,
		fontWeight: '700',
		marginTop: 2
	},
	compliancePill: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 5,
		borderRadius: 999
	},
	complianceText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.primary
	},
	metricGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 10,
		borderTopWidth: 1,
		borderTopColor: brand.colors.border,
		paddingTop: 14
	},
	metricItem: {
		width: '47%',
		backgroundColor: brand.colors.canvas,
		borderRadius: 14,
		padding: 12,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	metricValue: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink
	},
	metricLabel: {
		fontSize: 9,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		letterSpacing: 0.5,
		marginTop: 2
	},
	card: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		...shadows.soft
	},
	cardHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 10
	},
	cardTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	cardDesc: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		lineHeight: 19,
		marginVertical: 8
	},
	cohortBody: {
		fontSize: 13,
		lineHeight: 20,
		color: brand.colors.inkSoft
	},
	noteInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		padding: 12,
		fontSize: 13,
		color: brand.colors.ink,
		minHeight: 80,
		textAlignVertical: 'top',
		marginBottom: 12
	},
	sendNoteBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.primary,
		paddingVertical: 14,
		borderRadius: 14
	},
	sendNoteBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
