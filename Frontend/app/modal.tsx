import React, { useCallback, useEffect, useState } from 'react'
import { createCompactStyles } from '@/constants/compact'
import {
	View,
	Text,
	TextInput,
	Pressable,
	Switch,
	ScrollView,
	Alert,
	Animated,
	ActivityIndicator,
	Platform,
	type TextStyle,
	type ViewStyle
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { workspaceColors as colors, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme'
import { getAppBrandVisual } from '@/constants/app-brand'
import { generateAIBreakdown, type BreakdownSource } from '@/lib/ai-breakdown'
import { useAppContext } from '../context/AppContext'
import { WorkspaceAppearance, WorkspaceBackdrop } from '@/components/workspace-appearance'
import { HeaderNavButton } from '@/components/header-nav-button'

const PRIORITIES = ['Low Priority', 'Medium Priority', 'High Priority'] as const

export default function ModalScreen() {
	const { addTask, setNuclearMode, nuclearMode, blockedApps, toggleAppLock, editTask, deleteTask, tasks } =
		useAppContext()
	const params = useLocalSearchParams()
	const editId =
		typeof params.editId === 'string'
			? params.editId
			: Array.isArray(params.editId)
				? params.editId[0]
				: undefined
	const existingTask = editId ? tasks.find((t) => t.id === editId) : null
	const isEditing = Boolean(existingTask)
	const dueDate = typeof params.dueDate === 'string' ? params.dueDate : undefined
	const scheduledTime = typeof params.scheduledTime === 'string' ? params.scheduledTime : undefined
	const scheduledDate = dueDate ? new Date(`${dueDate}T12:00:00`) : undefined
	const scheduledDay = scheduledDate && Number.isFinite(scheduledDate.getTime())
		? scheduledDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
		: ''
	const scheduleLabel = [scheduledDay, scheduledTime].filter(Boolean).join(' · ')

	const [taskName, setTaskName] = useState(existingTask?.title ?? '')
	const [useAIBreakdown, setUseAIBreakdown] = useState(
		existingTask?.source === 'ai' || Boolean(existingTask?.breakdownSteps?.length) || !isEditing
	)
	const [duration, setDuration] = useState(existingTask?.durationMinutes ?? 25)
	const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>(
		(existingTask?.priority as (typeof PRIORITIES)[number]) ?? 'High Priority'
	)
	const [aiBreakdownPreview, setAiBreakdownPreview] = useState<string[]>(existingTask?.breakdownSteps ?? [])
	const [aiBreakdownSource, setAiBreakdownSource] = useState<BreakdownSource | 'manual'>(
		existingTask?.source === 'ai' ? 'ai' : existingTask?.breakdownSteps?.length ? 'fallback' : 'manual'
	)
	const [aiBreakdownNote, setAiBreakdownNote] = useState(existingTask?.notes ?? '')
	const [isGeneratingBreakdown, setIsGeneratingBreakdown] = useState(false)

	const [fadeAnim] = useState(() => new Animated.Value(0))

	useEffect(() => {
		Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: Platform.OS !== 'web' }).start()
	}, [fadeAnim])

	const clearBreakdownPreview = () => {
		setAiBreakdownPreview([])
		setAiBreakdownSource('manual')
		setAiBreakdownNote('')
	}

	const handleTaskNameChange = (value: string) => {
		setTaskName(value)
		if (useAIBreakdown) clearBreakdownPreview()
	}

	const handleDurationChange = (value: number) => {
		setDuration(value)
		if (useAIBreakdown) clearBreakdownPreview()
	}

	const handleGenerateBreakdown = useCallback(
		async (titleOverride?: string) => {
			const title = (titleOverride ?? taskName).trim()
			if (!title || !useAIBreakdown) return null

			setIsGeneratingBreakdown(true)
			try {
				const result = await generateAIBreakdown({
					task: title,
					durationMinutes: duration,
					maxSteps: 4
				})
				setAiBreakdownPreview(result.steps)
				setAiBreakdownSource(result.source)
				setAiBreakdownNote(result.note)
				return result
			} finally {
				setIsGeneratingBreakdown(false)
			}
		},
		[duration, taskName, useAIBreakdown]
	)

	const handleSave = async () => {
		const trimmedTitle = taskName.trim()
		if (!trimmedTitle) return

		let steps = aiBreakdownPreview
		let note = aiBreakdownNote
		let source: 'ai' | 'manual' = useAIBreakdown ? 'ai' : 'manual'

		if (useAIBreakdown && steps.length === 0) {
			const generated = await handleGenerateBreakdown(trimmedTitle)
			if (generated) {
				steps = generated.steps
				note = generated.note
				source = 'ai'
			}
		}

		if (isEditing && editId) {
			editTask(editId, trimmedTitle, priority, duration, {
				breakdownSteps: useAIBreakdown ? steps : [],
				notes: useAIBreakdown ? note || 'Generated with AI task breakdown helper.' : '',
				source
			})
		} else {
			addTask(trimmedTitle, priority, duration, {
				breakdownSteps: useAIBreakdown ? steps : undefined,
				notes: useAIBreakdown ? note || 'Generated with AI task breakdown helper.' : undefined,
				dueDate: scheduledDay ? dueDate : undefined,
				scheduledTime,
				source
			})
		}

		if (router.canGoBack()) router.back()
		else router.replace('/dashboard')
	}

	const handleDelete = () => {
		if (!editId) return
		Alert.alert('Delete task?', `"${taskName}" will be permanently removed.`, [
			{ text: 'Cancel', style: 'cancel' },
			{
				text: 'Delete',
				style: 'destructive',
				onPress: () => {
					deleteTask(editId)
					if (router.canGoBack()) router.back()
					else router.replace('/dashboard')
				}
			}
		])
	}

	return (
		<SafeAreaView style={styles.container}>
			<WorkspaceBackdrop />
			<View style={styles.header}>
				<View style={styles.titleWrap}>
					<Text accessibilityRole="header" style={styles.headerTitle}>{isEditing ? 'Edit task' : 'New focus block'}</Text>
					<Text style={styles.headerSubtitle}>
						{isEditing
							? 'Update the details for this task.'
							: scheduleLabel || 'Choose a task and how long to spend on it.'}
					</Text>
				</View>
				<WorkspaceAppearance.Provider value={true}>
					<HeaderNavButton icon="close" fallbackHref="/dashboard" />
				</WorkspaceAppearance.Provider>
			</View>

			<Animated.View style={{ flex: 1, opacity: fadeAnim }}>
				<ScrollView
					style={styles.formContainer}
					contentContainerStyle={styles.formContent}
					showsVerticalScrollIndicator={false}
				>
					<Text style={styles.label}>Task title</Text>
					<TextInput
						style={styles.textInput}
						placeholder="Finish API integration, review notes, plan tomorrow..."
						placeholderTextColor={colors.inkSoft}
						value={taskName}
						onChangeText={handleTaskNameChange}
						autoFocus
						multiline
						numberOfLines={2}
					/>

					<View style={styles.card}>
						<View style={styles.cardHeader}>
							<Ionicons name="sparkles-outline" size={18} color={colors.primary} />
							<Text style={styles.cardTitle}>Step-by-step help</Text>
							<Switch
								trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
								thumbColor={colors.ink}
								onValueChange={(nextEnabled) => {
									setUseAIBreakdown(nextEnabled)
									if (!nextEnabled) clearBreakdownPreview()
								}}
								value={useAIBreakdown}
							/>
						</View>
						<Text style={styles.cardBody}>
							Keep this on if you want Sage Mode to encourage a smaller, easier first step.
						</Text>
					</View>

					{useAIBreakdown && taskName.trim().length > 0 && (
						<View style={styles.card}>
							<View style={styles.cardHeader}>
								<View style={styles.cardHeaderSimple}>
									<Ionicons name="flash-outline" size={18} color={colors.primary} />
									<Text style={styles.cardTitle}>AI breakdown preview</Text>
								</View>
								<Pressable
									style={[
										styles.generateButton,
										(isGeneratingBreakdown || taskName.trim().length === 0) && styles.generateButtonDisabled
									]}
									onPress={() => {
										handleGenerateBreakdown().catch(() => {
											Alert.alert('Could not generate steps', 'Please try again in a moment.')
										})
									}}
									disabled={isGeneratingBreakdown || taskName.trim().length === 0}
								>
									{isGeneratingBreakdown ? (
										<ActivityIndicator size="small" color={colors.ink} />
									) : (
										<>
											<Ionicons name="sparkles" size={14} color={colors.ink} />
											<Text style={styles.generateButtonText}>
												{aiBreakdownPreview.length > 0 ? 'Regenerate' : 'Generate'}
											</Text>
										</>
									)}
								</Pressable>
							</View>
							<Text style={styles.cardBody}>
								These steps will be attached to this task so you can execute faster.
							</Text>
							{aiBreakdownSource !== 'manual' && (
								<Text style={styles.breakdownMeta}>
									{aiBreakdownSource === 'ai'
										? `Live AI steps. ${aiBreakdownNote}`
										: `Fallback steps. ${aiBreakdownNote}`}
								</Text>
							)}
							<View style={styles.breakdownList}>
								{aiBreakdownPreview.length > 0 ? (
									aiBreakdownPreview.map((step, index) => (
										<View key={`${step}-${index}`} style={styles.breakdownRow}>
											<View style={styles.breakdownIndex}>
												<Text style={styles.breakdownIndexText}>{index + 1}</Text>
											</View>
											<Text style={styles.breakdownStepText}>{step}</Text>
										</View>
									))
								) : (
									<Text style={styles.emptyBreakdownText}>
										Tap Generate to create an actionable plan for this task.
									</Text>
								)}
							</View>
						</View>
					)}

					<View style={styles.card}>
						<View style={styles.cardHeaderSimple}>
							<Ionicons name="flag-outline" size={18} color={colors.primary} />
							<Text style={styles.cardTitle}>Priority</Text>
						</View>
						<View style={styles.chipRow}>
							{PRIORITIES.map((item) => {
								const isActive = priority === item
								return (
									<Pressable
										key={item}
										style={[styles.choiceChip, isActive && styles.choiceChipActive]}
										onPress={() => setPriority(item)}
									>
										<Text style={[styles.choiceChipText, isActive && styles.choiceChipTextActive]}>
											{item.replace(' Priority', '')}
										</Text>
									</Pressable>
								)
							})}
						</View>
					</View>

					<View style={styles.card}>
						<View style={styles.cardHeaderSimple}>
							<Ionicons name="timer-outline" size={18} color={colors.primary} />
							<Text style={styles.cardTitle}>Session length</Text>
						</View>
						<View style={styles.chipRow}>
							{[15, 25, 45, 60].map((minutes) => {
								const isActive = duration === minutes
								return (
									<Pressable
										key={minutes}
										style={[styles.choiceChip, isActive && styles.choiceChipActive]}
										onPress={() => handleDurationChange(minutes)}
									>
										<Text style={[styles.choiceChipText, isActive && styles.choiceChipTextActive]}>
											{minutes}m
										</Text>
									</Pressable>
								)
							})}
						</View>
					</View>

					{!isEditing && (
						<View style={styles.card}>
							<View style={styles.cardHeader}>
								<View style={styles.cardHeaderSimple}>
									<Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
									<Text style={styles.cardTitle}>Focus shield</Text>
								</View>
								<Switch
									trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
									thumbColor={colors.ink}
									onValueChange={setNuclearMode}
									value={nuclearMode}
								/>
							</View>
							<Text style={styles.cardBody}>
								Pause your selected distracting apps while this session is active.
							</Text>

							{nuclearMode && (
								<View style={styles.appGrid}>
									{blockedApps.map((app) => {
										const appVisual = getAppBrandVisual(app.name)
										return (
											<Pressable
												key={app.id}
												style={[
													styles.appBadge,
													{ borderColor: appVisual.progressColor },
													app.locked && styles.appBadgeActive
												]}
												onPress={() => toggleAppLock(app.id)}
											>
												<Ionicons
													name={app.icon as React.ComponentProps<typeof Ionicons>['name']}
													size={14}
													color={appVisual.progressColor}
												/>
												<Text style={[styles.appBadgeText, app.locked && styles.appBadgeTextActive]}>
													{app.name}
												</Text>
											</Pressable>
										)
									})}
								</View>
							)}
						</View>
					)}
				</ScrollView>
			</Animated.View>

			<View style={styles.bottomSection}>
				{isEditing && (
					<Pressable style={styles.deleteButton} onPress={handleDelete}>
						<Ionicons name="trash-outline" size={18} color={colors.danger} />
						<Text style={styles.deleteButtonText}>Delete task</Text>
					</Pressable>
				)}
				<Pressable
					style={[
						styles.createButton,
						(taskName.trim() === '' || isGeneratingBreakdown) && styles.createButtonDisabled
					]}
					onPress={handleSave}
					disabled={taskName.trim() === '' || isGeneratingBreakdown}
				>
					<Text style={styles.createButtonText}>
						{isGeneratingBreakdown ? 'Generating AI steps...' : isEditing ? 'Save changes' : 'Create session'}
					</Text>
				</Pressable>
			</View>
		</SafeAreaView>
	)
}

const styles = createCompactStyles({
	container: { flex: 1, backgroundColor: colors.canvas },
	header: {
		width: '100%',
		maxWidth: 720,
		alignSelf: 'center',
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		paddingHorizontal: 16,
		paddingTop: 12,
		marginBottom: 20
	},
	titleWrap: { flex: 1, paddingRight: 16 },
	headerTitle: { ...workspaceHeading, fontSize: 29, lineHeight: 35, marginBottom: 4 },
	headerSubtitle: { color: colors.inkSoft, fontSize: 15, lineHeight: 22 },
	formContainer: { flex: 1 },
	formContent: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 24 },
	label: {
		color: colors.inkSoft,
		fontSize: 12,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 1.2,
		marginBottom: 10
	},
	textInput: {
		minHeight: 64,
		borderRadius: 18,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 18,
		paddingVertical: 14,
		color: colors.ink,
		fontSize: 16,
		fontWeight: '600',
		marginBottom: 16,
		textAlignVertical: 'top'
	},
	card: {
		backgroundColor: colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: colors.border,
		padding: 16,
		marginBottom: 12,
		...shadows.soft
	},
	cardHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 8,
		gap: 10
	},
	cardHeaderSimple: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	cardTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
	cardBody: { color: colors.inkSoft, fontSize: 14, lineHeight: 21 },
	generateButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		borderRadius: 12,
		backgroundColor: colors.surfaceSoft,
		borderWidth: 1,
		borderColor: colors.border,
		paddingHorizontal: 12,
		paddingVertical: 8,
		minWidth: 110
	},
	generateButtonDisabled: {
		opacity: 0.6
	},
	generateButtonText: {
		color: colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
	choiceChip: {
		minWidth: 86,
		borderRadius: 14,
		backgroundColor: colors.surfaceSoft,
		paddingHorizontal: 14,
		paddingVertical: 11,
		alignItems: 'center',
		justifyContent: 'center'
	},
	choiceChipActive: { backgroundColor: colors.primarySoft },
	choiceChipText: { color: colors.inkSoft, fontSize: 13, fontWeight: '700' },
	choiceChipTextActive: { color: colors.ink },
	appGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
	appBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		borderRadius: 14,
		backgroundColor: colors.surfaceSoft,
		paddingHorizontal: 12,
		paddingVertical: 8
	},
	appBadgeActive: { backgroundColor: colors.primarySoft },
	appBadgeText: { color: colors.inkSoft, fontSize: 12, fontWeight: '700' },
	appBadgeTextActive: { color: colors.ink },
	breakdownList: {
		marginTop: 10,
		gap: 8
	},
	breakdownMeta: {
		marginTop: 8,
		color: colors.primary,
		fontSize: 12,
		fontWeight: '700',
		lineHeight: 18
	},
	breakdownRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 8
	},
	breakdownIndex: {
		width: 22,
		height: 22,
		borderRadius: 11,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	breakdownIndexText: {
		color: colors.ink,
		fontSize: 12,
		fontWeight: '800'
	},
	breakdownStepText: {
		flex: 1,
		color: colors.inkSoft,
		fontSize: 13,
		lineHeight: 19
	},
	emptyBreakdownText: {
		color: colors.inkSoft,
		fontSize: 13,
		lineHeight: 19,
		fontStyle: 'italic'
	},
	bottomSection: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 24, paddingTop: 8, gap: 10 },
	deleteButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: colors.border,
		backgroundColor: colors.dangerSurface,
		paddingVertical: 14
	},
	deleteButtonText: { color: colors.danger, fontSize: 15, fontWeight: '700' },
	createButton: {
		borderRadius: 20,
		backgroundColor: colors.action,
		paddingVertical: 18,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	},
	createButtonDisabled: { opacity: 0.45 },
	createButtonText: { color: colors.onAction, fontSize: 16, fontWeight: '800' }
} satisfies Record<string, TextStyle | ViewStyle>)
