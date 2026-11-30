import React from 'react'
import { View, Text, StyleSheet, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { shadows } from '@/constants/brand'
import { lightColors, workspaceColors, type SharedColors } from '@/constants/workspace-theme'
import { useAppColors } from '@/components/workspace-appearance'
import { useAppContext } from '@/context/AppContext'

export function WidgetPreview() {
	const colors = useAppColors()
	const styles = colors === workspaceColors ? workspaceStyles : lightStyles
	const { tasks, daysConsecutive, toggleTaskCompletion, setActiveTaskId, setNuclearMode } = useAppContext()

	const pendingTasks = tasks.filter((t) => !t.isCompleted)
	const nextTask = pendingTasks[0] || null
	const completedCount = tasks.filter((t) => t.isCompleted).length
	const totalCount = tasks.length
	const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

	const handleStartFocus = () => {
		if (nextTask) {
			setActiveTaskId(nextTask.id)
			setNuclearMode(true)
			router.push('/pomodoro')
		} else {
			router.push('/modal')
		}
	}

	return (
		<View style={styles.container}>
			<View style={styles.topRow}>
				<View style={styles.logoRow}>
					<View style={styles.miniIcon}>
						<Ionicons name="sparkles" size={14} color={colors.primary} />
					</View>
					<Text style={styles.widgetBrand}>SAGE MODE WIDGET</Text>
				</View>
				<View style={styles.streakBadge}>
					<Text style={styles.streakEmoji}>🔥</Text>
					<Text style={styles.streakText}>{daysConsecutive}d Streak</Text>
				</View>
			</View>

			<View style={styles.taskCard}>
				{nextTask ? (
					<View style={styles.taskInner}>
						<Pressable
							onPress={() => toggleTaskCompletion(nextTask.id)}
							style={styles.checkCircle}
						>
							<Ionicons name="ellipse-outline" size={20} color={colors.inkSoft} />
						</Pressable>
						<View style={styles.taskTextWrap}>
							<Text style={styles.taskTitle} numberOfLines={1}>
								{nextTask.title}
							</Text>
							<Text style={styles.taskMeta}>
								{nextTask.durationMinutes}m • {nextTask.priority.replace(' Priority', '')}
							</Text>
						</View>
						<Pressable onPress={handleStartFocus} style={styles.playBtn}>
							<Ionicons name="play" size={14} color={colors.onPrimary} />
						</Pressable>
					</View>
				) : (
					<View style={styles.noTaskWrap}>
						<Text style={styles.noTaskText}>All clear for today! Tap + to plan your next block.</Text>
					</View>
				)}
			</View>

			<View style={styles.footerRow}>
				<Text style={styles.footerLabel}>
					{completedCount}/{totalCount} Completed ({progressPercent}%)
				</Text>
				<View style={styles.progressBar}>
					<View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
				</View>
			</View>
		</View>
	)
}

const makeStyles = (colors: SharedColors) => StyleSheet.create({
	container: {
		backgroundColor: colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 16,
		marginVertical: 10,
		...shadows.card
	},
	topRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12
	},
	logoRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6
	},
	miniIcon: {
		width: 22,
		height: 22,
		borderRadius: 11,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	widgetBrand: {
		fontSize: 11,
		fontWeight: '800',
		color: colors.inkSoft,
		letterSpacing: 1
	},
	streakBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: colors.surfaceSoft,
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 999
	},
	streakEmoji: {
		fontSize: 12
	},
	streakText: {
		fontSize: 12,
		fontWeight: '800',
		color: colors.ink
	},
	taskCard: {
		backgroundColor: colors.canvas,
		borderRadius: 16,
		padding: 12,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: colors.border
	},
	taskInner: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10
	},
	checkCircle: {
		padding: 2
	},
	taskTextWrap: {
		flex: 1
	},
	taskTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: colors.ink
	},
	taskMeta: {
		fontSize: 12,
		color: colors.inkSoft,
		marginTop: 2
	},
	playBtn: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: colors.primary,
		alignItems: 'center',
		justifyContent: 'center'
	},
	noTaskWrap: {
		paddingVertical: 6
	},
	noTaskText: {
		fontSize: 13,
		color: colors.inkSoft,
		fontStyle: 'italic'
	},
	footerRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12
	},
	footerLabel: {
		fontSize: 11,
		fontWeight: '700',
		color: colors.inkSoft
	},
	progressBar: {
		flex: 1,
		height: 6,
		borderRadius: 3,
		backgroundColor: colors.surfaceSoft,
		overflow: 'hidden'
	},
	progressFill: {
		height: '100%',
		backgroundColor: colors.primary,
		borderRadius: 3
	}
})

const lightStyles = makeStyles(lightColors)
const workspaceStyles = makeStyles(workspaceColors)
