import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert, Modal } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

interface StudyPlan {
	id: string
	title: string
	duration: string
	difficulty: string
	author: string
	description: string
	icon: React.ComponentProps<typeof Ionicons>['name']
}

interface Soundscape {
	id: string
	title: string
	category: string
	frequency: string
	icon: React.ComponentProps<typeof Ionicons>['name']
}

interface RhythmPack {
	id: string
	name: string
	workMin: number
	restMin: number
	cycles: number
	tagline: string
}

const STUDY_PLANS: StudyPlan[] = [
	{
		id: 'p1',
		title: '30-Day Exam Marathon Sprint',
		duration: '4 Weeks',
		difficulty: 'High Intensity',
		author: 'Sage Academic Team',
		description: 'Structured 6-hour daily blocks tailored for final revision, mock test review, and zero relapse.',
		icon: 'trophy-outline'
	},
	{
		id: 'p2',
		title: 'Dopamine Detox & Focus Reset',
		duration: '7 Days',
		difficulty: 'Strict',
		author: 'Neuro-Habit Lab',
		description: 'Progressively shrinks recreational screen quotas while building 45-minute unbroken focus tolerance.',
		icon: 'leaf-outline'
	},
	{
		id: 'p3',
		title: 'Active Recall & Spaced Repetition Pack',
		duration: 'Ongoing',
		difficulty: 'All Levels',
		author: 'Dr. Evelyn Ward',
		description: 'Systematic daily card rotation schedule designed around the Ebbinghaus forgetting curve.',
		icon: 'repeat-outline'
	}
]

const SOUNDSCAPES: Soundscape[] = [
	{ id: 'snd1', title: '40Hz Gamma Brainwave Pulse', category: 'Neuro-Acoustic', frequency: '40 Hz', icon: 'pulse' },
	{ id: 'snd2', title: 'Kyoto Rainstorm Library', category: 'Nature Ambient', frequency: 'Pink Noise', icon: 'rainy' },
	{ id: 'snd3', title: 'Deep Work Lo-Fi Tape 1998', category: 'Beats', frequency: 'Analog Warmth', icon: 'musical-notes' },
	{ id: 'snd4', title: 'Alpine Wind & Distant Thunder', category: 'Brown Noise', frequency: 'Deep Resonance', icon: 'cloudy' }
]

const RHYTHM_PACKS: RhythmPack[] = [
	{ id: 'rp1', name: 'Ultradian Deep Work', workMin: 90, restMin: 20, cycles: 3, tagline: 'Aligned with biological peak flow cycles' },
	{ id: 'rp2', name: 'Classic Pomodoro Master', workMin: 25, restMin: 5, cycles: 4, tagline: 'Perfect for textbook readings & card reviews' },
	{ id: 'rp3', name: 'Micro-Sprint Rapid Fire', workMin: 15, restMin: 3, cycles: 6, tagline: 'For conquering resistance when feeling lazy' }
]

export default function ContentLibraryScreen() {
	const [activeTab, setActiveTab] = useState<'plans' | 'audio' | 'rhythms'>('plans')
	const [playingSoundId, setPlayingSoundId] = useState<string | null>(null)
	const [isCreatorModalOpen, setIsCreatorModalOpen] = useState(false)
	const [creatorPlanTitle, setCreatorPlanTitle] = useState('')
	const [creatorPlanDesc, setCreatorPlanDesc] = useState('')

	const handleToggleAudio = (id: string, title: string) => {
		if (playingSoundId === id) {
			setPlayingSoundId(null)
		} else {
			setPlayingSoundId(id)
			Alert.alert('Soundscape Active 🎧', `Now playing "${title}" in background.`)
		}
	}

	const handlePublishCreatorPack = () => {
		if (!creatorPlanTitle.trim()) return
		Alert.alert('Published to Community! 🚀', `Your study blueprint "${creatorPlanTitle}" is now available in Creator View.`)
		setCreatorPlanTitle('')
		setCreatorPlanDesc('')
		setIsCreatorModalOpen(false)
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<View style={styles.titleWrap}>
					<Text style={styles.headerTitle}>Curated Content & Packs</Text>
					<Text style={styles.headerSubtitle}>Study plans, acoustics & rhythm packs</Text>
				</View>
				<Pressable style={styles.creatorBtn} onPress={() => setIsCreatorModalOpen(true)}>
					<Ionicons name="sparkles" size={16} color={brand.colors.ink} />
					<Text style={styles.creatorBtnText}>Creator</Text>
				</Pressable>
			</View>

			{/* Navigation Tabs */}
			<View style={styles.segmentedRow}>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'plans' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('plans')}
				>
					<Text style={[styles.segmentText, activeTab === 'plans' && styles.segmentTextActive]}>Plans</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'audio' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('audio')}
				>
					<Text style={[styles.segmentText, activeTab === 'audio' && styles.segmentTextActive]}>
						Soundscapes
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'rhythms' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('rhythms')}
				>
					<Text style={[styles.segmentText, activeTab === 'rhythms' && styles.segmentTextActive]}>
						Rhythm Packs
					</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{activeTab === 'plans' && (
					<View style={styles.plansSection}>
						<Text style={styles.sectionHeading}>Curated Study Blueprints</Text>
						{STUDY_PLANS.map((plan) => (
							<View key={plan.id} style={styles.planCard}>
								<View style={styles.planTopRow}>
									<View style={styles.planIcon}>
										<Ionicons name={plan.icon} size={22} color={brand.colors.primary} />
									</View>
									<View style={styles.planMeta}>
										<Text style={styles.planTitle}>{plan.title}</Text>
										<Text style={styles.planAuthor}>By {plan.author} • {plan.duration}</Text>
									</View>
									<View style={styles.difficultyBadge}>
										<Text style={styles.difficultyText}>{plan.difficulty}</Text>
									</View>
								</View>
								<Text style={styles.planDesc}>{plan.description}</Text>
								<Pressable
									style={styles.adoptPlanBtn}
									onPress={() => Alert.alert('Plan Adopted', `"${plan.title}" schedule applied to your planner.`)}
								>
									<Text style={styles.adoptPlanBtnText}>Apply Study Blueprint</Text>
								</Pressable>
							</View>
						))}
					</View>
				)}

				{activeTab === 'audio' && (
					<View style={styles.audioSection}>
						<Text style={styles.sectionHeading}>Focus Acoustics & Binaural Beats</Text>
						{SOUNDSCAPES.map((snd) => {
							const isPlaying = playingSoundId === snd.id
							return (
								<Pressable
									key={snd.id}
									style={[styles.soundCard, isPlaying && styles.soundCardActive]}
									onPress={() => handleToggleAudio(snd.id, snd.title)}
								>
									<View style={[styles.soundIcon, isPlaying && styles.soundIconActive]}>
										<Ionicons
											name={isPlaying ? 'pause' : snd.icon}
											size={20}
											color={isPlaying ? brand.colors.ink : brand.colors.primary}
										/>
									</View>
									<View style={styles.soundInfo}>
										<Text style={styles.soundTitle}>{snd.title}</Text>
										<Text style={styles.soundSub}>
											{snd.category} • {snd.frequency}
										</Text>
									</View>
									<View style={[styles.playPill, isPlaying && styles.playPillActive]}>
										<Text style={[styles.playPillText, isPlaying && styles.playPillTextActive]}>
											{isPlaying ? 'Playing' : 'Play'}
										</Text>
									</View>
								</Pressable>
							)
						})}
					</View>
				)}

				{activeTab === 'rhythms' && (
					<View style={styles.rhythmsSection}>
						<Text style={styles.sectionHeading}>Pre-Set Timing Packs</Text>
						{RHYTHM_PACKS.map((rp) => (
							<View key={rp.id} style={styles.rhythmCard}>
								<View style={styles.rhythmTop}>
									<Text style={styles.rhythmName}>{rp.name}</Text>
									<View style={styles.ratioPill}>
										<Text style={styles.ratioText}>
											{rp.workMin}m / {rp.restMin}m
										</Text>
									</View>
								</View>
								<Text style={styles.rhythmTagline}>{rp.tagline}</Text>
								<Pressable
									style={styles.loadRhythmBtn}
									onPress={() => {
										Alert.alert('Rhythm Loaded', `Timer set to ${rp.workMin}m Focus / ${rp.restMin}m Rest.`)
										router.push('/pomodoro')
									}}
								>
									<Ionicons name="timer-outline" size={16} color={brand.colors.ink} />
									<Text style={styles.loadRhythmBtnText}>Load into Timer</Text>
								</Pressable>
							</View>
						))}
					</View>
				)}
			</ScrollView>

			{/* Creator View Modal */}
			{isCreatorModalOpen && (
				<Modal visible transparent animationType="slide" onRequestClose={() => setIsCreatorModalOpen(false)}>
					<View style={styles.modalBackdrop}>
						<View style={styles.modalCard}>
							<View style={styles.modalHeader}>
								<Text style={styles.modalHeaderTitle}>Author Study Blueprint</Text>
								<Pressable onPress={() => setIsCreatorModalOpen(false)} style={styles.closeBtn}>
									<Ionicons name="close" size={20} color={brand.colors.ink} />
								</Pressable>
							</View>
							<Text style={styles.modalDesc}>
								Publish your personalized study timing, syllabus roadmap, or rhythm cadence for the Sage community.
							</Text>

							<TextInput
								style={styles.creatorInput}
								placeholder="Blueprint Name (e.g. 14-Day Microeconomics Blitz)"
								placeholderTextColor={brand.colors.inkSoft}
								value={creatorPlanTitle}
								onChangeText={setCreatorPlanTitle}
								autoFocus
							/>

							<TextInput
								style={[styles.creatorInput, { minHeight: 90, textAlignVertical: 'top' }]}
								placeholder="Describe the methodology, session lengths, and daily targets..."
								placeholderTextColor={brand.colors.inkSoft}
								value={creatorPlanDesc}
								onChangeText={setCreatorPlanDesc}
								multiline
							/>

							<Pressable style={styles.publishBtn} onPress={handlePublishCreatorPack}>
								<Text style={styles.publishBtnText}>Publish to Community</Text>
							</Pressable>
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
	creatorBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 12,
		paddingVertical: 7,
		borderRadius: 12,
		...shadows.soft
	},
	creatorBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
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
		paddingVertical: 9,
		borderRadius: 999,
		alignItems: 'center'
	},
	segmentBtnActive: {
		backgroundColor: brand.colors.surface,
		...shadows.soft
	},
	segmentText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	segmentTextActive: {
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	sectionHeading: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 6
	},
	plansSection: {
		gap: 12
	},
	planCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	planTopRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		marginBottom: 8
	},
	planIcon: {
		width: 40,
		height: 40,
		borderRadius: 14,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	planMeta: {
		flex: 1
	},
	planTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	planAuthor: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	difficultyBadge: {
		backgroundColor: brand.colors.canvas,
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 6
	},
	difficultyText: {
		fontSize: 10,
		fontWeight: '800',
		color: brand.colors.primary
	},
	planDesc: {
		fontSize: 12,
		lineHeight: 18,
		color: brand.colors.inkSoft,
		marginBottom: 12
	},
	adoptPlanBtn: {
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 12,
		paddingVertical: 10,
		alignItems: 'center'
	},
	adoptPlanBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	audioSection: {
		gap: 10
	},
	soundCard: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		backgroundColor: brand.colors.surface,
		borderRadius: 18,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14,
		...shadows.soft
	},
	soundCardActive: {
		borderColor: brand.colors.primary,
		backgroundColor: 'rgba(45, 190, 142, 0.08)'
	},
	soundIcon: {
		width: 42,
		height: 42,
		borderRadius: 21,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	soundIconActive: {
		backgroundColor: brand.colors.primary
	},
	soundInfo: {
		flex: 1
	},
	soundTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	soundSub: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 2
	},
	playPill: {
		backgroundColor: brand.colors.canvas,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999
	},
	playPillActive: {
		backgroundColor: brand.colors.primary
	},
	playPillText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.inkSoft
	},
	playPillTextActive: {
		color: brand.colors.ink
	},
	rhythmsSection: {
		gap: 12
	},
	rhythmCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	rhythmTop: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 6
	},
	rhythmName: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink
	},
	ratioPill: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 8
	},
	ratioText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.primary
	},
	rhythmTagline: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginBottom: 12
	},
	loadRhythmBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 12,
		paddingVertical: 10
	},
	loadRhythmBtnText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.ink
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(10,25,20,0.6)',
		justifyContent: 'flex-end'
	},
	modalCard: {
		backgroundColor: brand.colors.surface,
		borderTopLeftRadius: 28,
		borderTopRightRadius: 28,
		padding: 24,
		...shadows.card
	},
	modalHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 8
	},
	modalHeaderTitle: {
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
	modalDesc: {
		fontSize: 13,
		lineHeight: 19,
		color: brand.colors.inkSoft,
		marginBottom: 16
	},
	creatorInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: brand.colors.ink,
		marginBottom: 12
	},
	publishBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6
	},
	publishBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	}
})
