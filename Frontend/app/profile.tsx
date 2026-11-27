import React, { useState } from 'react'
import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

const EXAM_TYPES = [
	'UPSC / Civil Services',
	'JEE / NEET / STEM',
	'MCAT / Medical Board',
	'SAT / ACT / GRE / GMAT',
	'Bar Exam / Law School',
	'CFA / Finance / CPA',
	'University Finals / Thesis',
	'Self-Taught / Career Pivot'
]

const WAKE_TIMES = ['05:00 AM', '05:30 AM', '06:00 AM', '06:30 AM', '07:00 AM', '07:30 AM', '08:00 AM']

export default function ProfileScreen() {
	const { userProfile, updateUserProfile, logout, deleteAccount, daysConsecutive, xp, level } = useAppContext()

	const [name, setName] = useState(userProfile.name)
	const [email, setEmail] = useState(userProfile.email)
	const [examType, setExamType] = useState(userProfile.examType)
	const [goals, setGoals] = useState(userProfile.goals)
	const [wakeTime, setWakeTime] = useState(userProfile.wakeTime)
	const [isSaved, setIsSaved] = useState(false)

	const handleSave = () => {
		updateUserProfile({
			name: name.trim() || 'Sage Scholar',
			email: email.trim(),
			examType,
			goals: goals.trim(),
			wakeTime
		})
		setIsSaved(true)
		setTimeout(() => setIsSaved(false), 2000)
		Alert.alert('Profile Saved', 'Your study profile and targets have been updated.')
	}

	const handleSignOut = () => {
		Alert.alert('Sign Out', 'Are you sure you want to sign out of this device?', [
			{ text: 'Cancel', style: 'cancel' },
			{
				text: 'Sign Out',
				style: 'destructive',
				onPress: async () => {
					await logout()
					router.replace('/')
				}
			}
		])
	}

	const handleDeleteAccount = () => {
		Alert.alert(
			'Permanently Delete Account?',
			'This will erase all your tasks, streak history, study flashcards, and syllabus checkpoints. This cannot be undone.',
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete Forever',
					style: 'destructive',
					onPress: async () => {
						await deleteAccount()
						router.replace('/')
					}
				}
			]
		)
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Profile & Account</Text>
				<Pressable onPress={handleSave} style={styles.saveBtn}>
					<Text style={styles.saveBtnText}>{isSaved ? 'Saved!' : 'Save'}</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Avatar & High Level Badge */}
				<View style={styles.avatarCard}>
					<View style={styles.avatarCircle}>
						<Text style={styles.avatarInitials}>
							{name ? name.slice(0, 2).toUpperCase() : 'SG'}
						</Text>
					</View>
					<Text style={styles.profileName}>{name || 'Sage Scholar'}</Text>
					<View style={styles.badgeRow}>
						<View style={styles.rankBadge}>
							<Ionicons name="sparkles" size={12} color={brand.colors.primary} />
							<Text style={styles.rankBadgeText}>Level {level} Sage</Text>
						</View>
						<View style={styles.streakBadge}>
							<Text style={styles.streakBadgeText}>🔥 {daysConsecutive} Day Streak</Text>
						</View>
						{userProfile.isGuest && (
							<Pressable style={styles.guestBadge} onPress={() => router.push('/auth')}>
								<Text style={styles.guestBadgeText}>Guest Session • Tap to Link Account</Text>
							</Pressable>
						)}
					</View>
					{userProfile.isGuest && (
						<Pressable style={styles.guestBanner} onPress={() => router.push('/auth')}>
							<Ionicons name="cloud-upload-outline" size={18} color={brand.colors.primary} />
							<View style={{ flex: 1 }}>
								<Text style={styles.guestBannerTitle}>Link Account to Cloud</Text>
								<Text style={styles.guestBannerSub}>Save your streaks, syllabus checkpoints, and flashcards.</Text>
							</View>
							<Ionicons name="chevron-forward" size={16} color={brand.colors.inkSoft} />
						</Pressable>
					)}
				</View>

				{/* Personal Info */}
				<View style={styles.sectionCard}>
					<Text style={styles.sectionHeader}>Personal Details</Text>

					<View style={styles.fieldWrap}>
						<Text style={styles.fieldLabel}>Display Name</Text>
						<TextInput
							style={styles.textInput}
							value={name}
							onChangeText={setName}
							placeholder="Enter your name"
							placeholderTextColor={brand.colors.inkSoft}
						/>
					</View>

					<View style={styles.fieldWrap}>
						<Text style={styles.fieldLabel}>Email Address</Text>
						<TextInput
							style={styles.textInput}
							value={email}
							onChangeText={setEmail}
							placeholder="student@study.org"
							placeholderTextColor={brand.colors.inkSoft}
							keyboardType="email-address"
							autoCapitalize="none"
						/>
					</View>
				</View>

				{/* Academic / Exam Goals */}
				<View style={styles.sectionCard}>
					<Text style={styles.sectionHeader}>Academic Track & Target</Text>

					<Text style={styles.fieldLabel}>Select Primary Exam / Curriculum</Text>
					<View style={styles.chipsWrap}>
						{EXAM_TYPES.map((type) => {
							const isSelected = examType === type
							return (
								<Pressable
									key={type}
									style={[styles.choiceChip, isSelected && styles.choiceChipActive]}
									onPress={() => setExamType(type)}
								>
									<Text style={[styles.choiceChipText, isSelected && styles.choiceChipTextActive]}>
										{type}
									</Text>
								</Pressable>
							)
						})}
					</View>

					<View style={styles.fieldWrap}>
						<Text style={styles.fieldLabel}>Core Daily Goal</Text>
						<TextInput
							style={[styles.textInput, styles.textArea]}
							value={goals}
							onChangeText={setGoals}
							placeholder="e.g. 6 hours of deep focus, zero social media relapses, complete chapter 4"
							placeholderTextColor={brand.colors.inkSoft}
							multiline
							numberOfLines={3}
						/>
					</View>
				</View>

				{/* Sleep & Wake Rhythm */}
				<View style={styles.sectionCard}>
					<Text style={styles.sectionHeader}>Rhythm & Wake Time</Text>
					<Text style={styles.fieldLabel}>Scheduled Wake-Up Time</Text>
					<View style={styles.chipsWrap}>
						{WAKE_TIMES.map((time) => {
							const isSelected = wakeTime === time
							return (
								<Pressable
									key={time}
									style={[styles.choiceChip, isSelected && styles.choiceChipActive]}
									onPress={() => setWakeTime(time)}
								>
									<Text style={[styles.choiceChipText, isSelected && styles.choiceChipTextActive]}>
										{time}
									</Text>
								</Pressable>
							)
						})}
					</View>
				</View>

				{/* Account Actions */}
				<View style={styles.accountActionSection}>
					<Pressable style={styles.signOutBtn} onPress={handleSignOut}>
						<Ionicons name="log-out-outline" size={20} color={brand.colors.ink} />
						<Text style={styles.signOutText}>Sign Out</Text>
					</Pressable>

					<Pressable style={styles.deleteBtn} onPress={handleDeleteAccount}>
						<Ionicons name="trash-outline" size={18} color="#e74c3c" />
						<Text style={styles.deleteText}>Delete Account & Erase Data</Text>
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
		paddingBottom: 12
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	saveBtn: {
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 999
	},
	saveBtnText: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 48
	},
	avatarCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		alignItems: 'center',
		marginBottom: 16,
		...shadows.soft
	},
	avatarCircle: {
		width: 72,
		height: 72,
		borderRadius: 36,
		backgroundColor: brand.colors.surfaceSoft,
		borderWidth: 2,
		borderColor: brand.colors.primary,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 10
	},
	avatarInitials: {
		fontSize: 26,
		fontWeight: '900',
		color: brand.colors.primary
	},
	profileName: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 8
	},
	badgeRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		flexWrap: 'wrap',
		justifyContent: 'center'
	},
	rankBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 999
	},
	rankBadgeText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.primary
	},
	streakBadge: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 999
	},
	streakBadgeText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	guestBadge: {
		backgroundColor: 'rgba(255, 143, 174, 0.2)',
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 999
	},
	guestBadgeText: {
		fontSize: 11,
		fontWeight: '800',
		color: '#d63031'
	},
	guestBanner: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		marginTop: 14,
		paddingHorizontal: 14,
		paddingVertical: 10,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	guestBannerTitle: {
		fontSize: 13,
		fontWeight: '800',
		color: brand.colors.ink
	},
	guestBannerSub: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 1
	},
	sectionCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		marginBottom: 14,
		...shadows.soft
	},
	sectionHeader: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 14
	},
	fieldWrap: {
		marginBottom: 14
	},
	fieldLabel: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft,
		textTransform: 'uppercase',
		letterSpacing: 0.8,
		marginBottom: 8
	},
	textInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: brand.colors.ink
	},
	textArea: {
		minHeight: 76,
		textAlignVertical: 'top'
	},
	chipsWrap: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 8,
		marginBottom: 16
	},
	choiceChip: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 12
	},
	choiceChipActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: brand.colors.primary
	},
	choiceChipText: {
		fontSize: 12,
		fontWeight: '600',
		color: brand.colors.inkSoft
	},
	choiceChipTextActive: {
		color: brand.colors.ink,
		fontWeight: '800'
	},
	accountActionSection: {
		gap: 12,
		marginTop: 8
	},
	signOutBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 18,
		paddingVertical: 15,
		...shadows.soft
	},
	signOutText: {
		fontSize: 14,
		fontWeight: '700',
		color: brand.colors.ink
	},
	deleteBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: 'rgba(231, 76, 60, 0.08)',
		borderWidth: 1,
		borderColor: 'rgba(231, 76, 60, 0.2)',
		borderRadius: 18,
		paddingVertical: 14
	},
	deleteText: {
		fontSize: 13,
		fontWeight: '700',
		color: '#e74c3c'
	}
})
