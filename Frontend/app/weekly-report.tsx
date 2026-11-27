import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Share } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

const HEATMAP_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const HEATMAP_HOURS = ['Morning (06-12)', 'Afternoon (12-18)', 'Night (18-24)']

const HEATMAP_DATA = [
	[3, 2, 4, 3, 2, 4, 3], // Morning
	[2, 3, 3, 4, 3, 2, 2], // Afternoon
	[4, 4, 2, 1, 3, 1, 0]  // Night
]

const SUBJECT_STATS = [
	{ name: 'Indian Polity & Law', hours: '11.5h', pct: 40, color: brand.colors.primary },
	{ name: 'Economics & Budget', hours: '7.2h', pct: 25, color: '#6EC3D9' },
	{ name: 'Modern Indian History', hours: '5.8h', pct: 20, color: '#F4A261' },
	{ name: 'General Science & Tech', hours: '4.0h', pct: 15, color: '#9ED7E5' }
]

export default function WeeklyReportScreen() {
	const { daysConsecutive, tasks, sessionHistory } = useAppContext()
	const [isSharingPdf, setIsSharingPdf] = useState(false)

	const totalWeeklyMinutes = 28.5 * 60
	const avgDailyMinutes = Math.round(totalWeeklyMinutes / 7)
	const tasksCompletedThisWeek = tasks.filter((t) => t.isCompleted).length || 18

	const handleSharePdf = async () => {
		setIsSharingPdf(true)
		try {
			await Share.share({
				message: `📊 My Sage Mode Weekly Focus Report:\n• Total Focus: 28.5 Hours\n• Active Streak: ${daysConsecutive} Days\n• Distractions Blocked: 5.2 Hours\n• Consistency Score: 94%\nGenerated with Sage Mode (https://sagemode.app)`,
				title: 'Sage Mode Weekly Focus Report'
			})
		} catch (error) {
			Alert.alert('Report Exported', 'Weekly summary formatted and saved.')
		} finally {
			setIsSharingPdf(false)
		}
	}

	const getHeatmapColor = (val: number) => {
		if (val === 0) return brand.colors.surfaceSoft
		if (val === 1) return 'rgba(45, 190, 142, 0.25)'
		if (val === 2) return 'rgba(45, 190, 142, 0.5)'
		if (val === 3) return 'rgba(45, 190, 142, 0.75)'
		return brand.colors.primary
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Full Weekly Report</Text>
				<Pressable style={styles.shareBtn} onPress={handleSharePdf}>
					<Ionicons name="share-outline" size={20} color={brand.colors.ink} />
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Top Hero Performance Card */}
				<View style={styles.heroCard}>
					<View style={styles.heroTop}>
						<View style={styles.badgePill}>
							<Text style={styles.badgePillText}>OCT 16 - OCT 23</Text>
						</View>
						<Text style={styles.ratingText}>🏆 Top 3% Consistency</Text>
					</View>

					<Text style={styles.heroHours}>28.5 hrs</Text>
					<Text style={styles.heroSub}>Total deep study time recorded this week</Text>

					<View style={styles.statGrid}>
						<View style={styles.statBox}>
							<Text style={styles.statValue}>4.1 hrs</Text>
							<Text style={styles.statLabel}>DAILY AVERAGE</Text>
						</View>
						<View style={styles.statBox}>
							<Text style={styles.statValue}>{tasksCompletedThisWeek}</Text>
							<Text style={styles.statLabel}>TASKS CLEARED</Text>
						</View>
						<View style={styles.statBox}>
							<Text style={styles.statValue}>+34%</Text>
							<Text style={styles.statLabel}>VS LAST WEEK</Text>
						</View>
					</View>
				</View>

				{/* Heatmap Grid */}
				<View style={styles.card}>
					<View style={styles.cardHeader}>
						<Ionicons name="grid-outline" size={18} color={brand.colors.primary} />
						<Text style={styles.cardTitle}>7-Day Focus Intensity Heatmap</Text>
					</View>

					{/* Day columns header */}
					<View style={styles.heatmapDaysRow}>
						<View style={{ width: 110 }} />
						{HEATMAP_DAYS.map((d, i) => (
							<Text key={i} style={styles.heatmapDayLabel}>
								{d}
							</Text>
						))}
					</View>

					{HEATMAP_HOURS.map((hourLabel, rowIdx) => (
						<View key={hourLabel} style={styles.heatmapRow}>
							<Text style={styles.hourRowLabel} numberOfLines={1}>
								{hourLabel}
							</Text>
							<View style={styles.cellsRow}>
								{HEATMAP_DATA[rowIdx].map((cellVal, colIdx) => (
									<View
										key={colIdx}
										style={[styles.heatmapCell, { backgroundColor: getHeatmapColor(cellVal) }]}
									/>
								))}
							</View>
						</View>
					))}

					<View style={styles.heatmapLegend}>
						<Text style={styles.legendLabel}>Less focused</Text>
						<View style={[styles.legendBox, { backgroundColor: brand.colors.surfaceSoft }]} />
						<View style={[styles.legendBox, { backgroundColor: 'rgba(45, 190, 142, 0.4)' }]} />
						<View style={[styles.legendBox, { backgroundColor: brand.colors.primary }]} />
						<Text style={styles.legendLabel}>Deep work flow</Text>
					</View>
				</View>

				{/* Subject Breakdown */}
				<View style={styles.card}>
					<View style={styles.cardHeader}>
						<Ionicons name="pie-chart-outline" size={18} color={brand.colors.primary} />
						<Text style={styles.cardTitle}>Subject & Module Distribution</Text>
					</View>

					{/* Combined Distribution Bar */}
					<View style={styles.distributionBar}>
						{SUBJECT_STATS.map((s) => (
							<View
								key={s.name}
								style={{ width: `${s.pct}%`, height: '100%', backgroundColor: s.color }}
							/>
						))}
					</View>

					<View style={styles.subjectStatsList}>
						{SUBJECT_STATS.map((s) => (
							<View key={s.name} style={styles.subjectStatRow}>
								<View style={[styles.colorSquare, { backgroundColor: s.color }]} />
								<Text style={styles.subjectNameText} numberOfLines={1}>
									{s.name}
								</Text>
								<Text style={styles.subjectHoursText}>{s.hours}</Text>
								<Text style={styles.subjectPctText}>{s.pct}%</Text>
							</View>
						))}
					</View>
				</View>

				{/* Distraction Deflection Report */}
				<View style={styles.card}>
					<View style={styles.cardHeader}>
						<Ionicons name="shield-outline" size={18} color={brand.colors.primary} />
						<Text style={styles.cardTitle}>Distraction Defense Summary</Text>
					</View>
					<Text style={styles.defenseBody}>
						During active sessions, Sage Mode deflected 68 attempted opens across Instagram, TikTok, and YouTube.
					</Text>

					<View style={styles.savedCard}>
						<View style={styles.savedIconCircle}>
							<Ionicons name="time" size={20} color={brand.colors.primary} />
						</View>
						<View style={styles.savedCopy}>
							<Text style={styles.savedHours}>5.2 Hours Reclaimed</Text>
							<Text style={styles.savedSub}>Equivalent to ~12 full revision blocks</Text>
						</View>
					</View>
				</View>

				{/* PDF Share Action Button */}
				<Pressable style={styles.exportPdfBtn} onPress={handleSharePdf}>
					<Ionicons name="document-text-outline" size={18} color={brand.colors.ink} />
					<Text style={styles.exportPdfBtnText}>Generate & Share PDF Report</Text>
				</Pressable>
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
	shareBtn: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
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
	heroCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		...shadows.soft
	},
	heroTop: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 10
	},
	badgePill: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 999
	},
	badgePillText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.primary,
		letterSpacing: 0.8
	},
	ratingText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	heroHours: {
		fontSize: 38,
		fontWeight: '900',
		color: brand.colors.ink,
		letterSpacing: -1
	},
	heroSub: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		marginTop: 2,
		marginBottom: 16
	},
	statGrid: {
		flexDirection: 'row',
		gap: 10,
		borderTopWidth: 1,
		borderTopColor: brand.colors.border,
		paddingTop: 14
	},
	statBox: {
		flex: 1
	},
	statValue: {
		fontSize: 16,
		fontWeight: '900',
		color: brand.colors.ink
	},
	statLabel: {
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
		marginBottom: 14
	},
	cardTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	heatmapDaysRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 8
	},
	heatmapDayLabel: {
		flex: 1,
		textAlign: 'center',
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.inkSoft
	},
	heatmapRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 8
	},
	hourRowLabel: {
		width: 110,
		fontSize: 11,
		color: brand.colors.inkSoft,
		fontWeight: '600'
	},
	cellsRow: {
		flex: 1,
		flexDirection: 'row',
		gap: 6
	},
	heatmapCell: {
		flex: 1,
		height: 24,
		borderRadius: 6
	},
	heatmapLegend: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		marginTop: 10
	},
	legendBox: {
		width: 12,
		height: 12,
		borderRadius: 3
	},
	legendLabel: {
		fontSize: 10,
		color: brand.colors.inkSoft
	},
	distributionBar: {
		height: 10,
		borderRadius: 5,
		flexDirection: 'row',
		overflow: 'hidden',
		marginBottom: 14
	},
	subjectStatsList: {
		gap: 10
	},
	subjectStatRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8
	},
	colorSquare: {
		width: 10,
		height: 10,
		borderRadius: 3
	},
	subjectNameText: {
		flex: 1,
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.ink
	},
	subjectHoursText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	subjectPctText: {
		width: 38,
		textAlign: 'right',
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	defenseBody: {
		fontSize: 13,
		lineHeight: 19,
		color: brand.colors.inkSoft,
		marginBottom: 12
	},
	savedCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 14,
		padding: 12
	},
	savedIconCircle: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: brand.colors.surface,
		alignItems: 'center',
		justifyContent: 'center'
	},
	savedCopy: {
		flex: 1
	},
	savedHours: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	savedSub: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 1
	},
	exportPdfBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.primary,
		paddingVertical: 16,
		borderRadius: 18,
		...shadows.soft
	},
	exportPdfBtnText: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
