import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

interface FaqItem {
	id: string
	question: string
	answer: string
}

const FAQS: FaqItem[] = [
	{
		id: 'f1',
		question: 'How does Nuclear Mode differ from normal timers?',
		answer:
			'Standard timers merely count down. Nuclear Mode draws a hardware barrier over distracting apps (Instagram, TikTok, YouTube) and prevents you from opening them until your focus block concludes.'
	},
	{
		id: 'f2',
		question: 'What is Focus Debt and how do I clear it?',
		answer:
			'Opening distracting apps outside scheduled leisure accumulates Focus Debt minutes. The only way to redeem debt is by completing deep-work focus sessions, which reward recovery credits at a 2:1 ratio.'
	},
	{
		id: 'f3',
		question: 'Does Sage Mode inspect or upload my personal chats?',
		answer:
			'Never. Sage Mode uses Android Usage Access strictly to identify package names of running apps (e.g., com.instagram.android) to trigger the shield. No message contents or screens are ever viewed or uploaded.'
	},
	{
		id: 'f4',
		question: 'Can I sync my schedule across tablet and phone?',
		answer:
			'Yes! Open Settings > Backup & Sync Status to enable cloud checkpoints, or use the Export JSON feature to transfer your study deck anywhere.'
	}
]

const FEATURE_REQUESTS = [
	{ id: 'fr1', title: 'Smartwatch focus companion app', votes: 142, userVoted: false },
	{ id: 'fr2', title: 'Direct Notion & Obsidian study notes export', votes: 98, userVoted: true },
	{ id: 'fr3', title: 'PDF textbook highlighting to instant flashcards', votes: 185, userVoted: false }
]

export default function HelpCenterScreen() {
	const [activeTab, setActiveTab] = useState<'faq' | 'bug' | 'feature'>('faq')
	const [expandedFaqId, setExpandedFaqId] = useState<string | null>('f1')

	// Bug Report Form
	const [bugDesc, setBugDesc] = useState('')
	const [bugSteps, setBugSteps] = useState('')

	// Feature Request Form
	const [featureList, setFeatureList] = useState(FEATURE_REQUESTS)
	const [newFeatureTitle, setNewFeatureTitle] = useState('')

	const handleToggleVote = (id: string) => {
		setFeatureList((prev) =>
			prev.map((item) => {
				if (item.id !== id) return item
				const nextVoted = !item.userVoted
				return {
					...item,
					userVoted: nextVoted,
					votes: nextVoted ? item.votes + 1 : item.votes - 1
				}
			})
		)
	}

	const handleSubmitBug = () => {
		if (!bugDesc.trim()) {
			Alert.alert('Details required', 'Please describe what occurred.')
			return
		}
		Alert.alert('Bug Report Received 🛠️', 'Thank you! Our engineering team will review your report within 24 hours.')
		setBugDesc('')
		setBugSteps('')
	}

	const handleSubmitFeature = () => {
		if (!newFeatureTitle.trim()) return
		setFeatureList((prev) => [
			{ id: `fr-${Date.now()}`, title: newFeatureTitle.trim(), votes: 1, userVoted: true },
			...prev
		])
		Alert.alert('Idea Submitted! 💡', 'Your request has been added to the community voting roadmap.')
		setNewFeatureTitle('')
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Help Centre & Feedback</Text>
				<View style={{ width: 42 }} />
			</View>

			{/* Navigation Tabs */}
			<View style={styles.segmentedRow}>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'faq' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('faq')}
				>
					<Text style={[styles.segmentText, activeTab === 'faq' && styles.segmentTextActive]}>FAQ</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'bug' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('bug')}
				>
					<Text style={[styles.segmentText, activeTab === 'bug' && styles.segmentTextActive]}>
						Report Bug
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeTab === 'feature' && styles.segmentBtnActive]}
					onPress={() => setActiveTab('feature')}
				>
					<Text style={[styles.segmentText, activeTab === 'feature' && styles.segmentTextActive]}>
						Feature Board
					</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{activeTab === 'faq' && (
					<View style={styles.faqList}>
						<Text style={styles.sectionHeading}>Frequently Asked Questions</Text>
						{FAQS.map((faq) => {
							const isExpanded = expandedFaqId === faq.id
							return (
								<Pressable
									key={faq.id}
									style={styles.faqCard}
									onPress={() => setExpandedFaqId(isExpanded ? null : faq.id)}
								>
									<View style={styles.faqQuestionRow}>
										<Text style={styles.faqQuestionText}>{faq.question}</Text>
										<Ionicons
											name={isExpanded ? 'chevron-up' : 'chevron-down'}
											size={18}
											color={brand.colors.inkSoft}
										/>
									</View>
									{isExpanded && <Text style={styles.faqAnswerText}>{faq.answer}</Text>}
								</Pressable>
							)
						})}
					</View>
				)}

				{activeTab === 'bug' && (
					<View style={styles.formSection}>
						<Text style={styles.sectionHeading}>Report a Technical Issue</Text>
						<Text style={styles.sectionDesc}>
							Notice a glitch with app locking or timer counts? Let us know so we can patch it in the next update.
						</Text>

						<Text style={styles.fieldLabel}>What happened?</Text>
						<TextInput
							style={styles.inputArea}
							placeholder="Describe the unexpected behavior..."
							placeholderTextColor={brand.colors.inkSoft}
							value={bugDesc}
							onChangeText={setBugDesc}
							multiline
							numberOfLines={3}
						/>

						<Text style={styles.fieldLabel}>Steps to reproduce (optional)</Text>
						<TextInput
							style={styles.inputArea}
							placeholder="e.g. 1. Started Pomodoro, 2. Opened YouTube, 3. Shield did not trigger..."
							placeholderTextColor={brand.colors.inkSoft}
							value={bugSteps}
							onChangeText={setBugSteps}
							multiline
							numberOfLines={3}
						/>

						<Pressable style={styles.submitBtn} onPress={handleSubmitBug}>
							<Text style={styles.submitBtnText}>Submit Bug Report</Text>
						</Pressable>
					</View>
				)}

				{activeTab === 'feature' && (
					<View style={styles.featuresSection}>
						<Text style={styles.sectionHeading}>Community Feature Roadmap</Text>
						<Text style={styles.sectionDesc}>
							Vote for upcoming enhancements or submit your own ideas for future releases:
						</Text>

						<View style={styles.featureVotingList}>
							{featureList.map((item) => (
								<View key={item.id} style={styles.featureVoteCard}>
									<Text style={styles.featureItemTitle}>{item.title}</Text>
									<Pressable
										style={[styles.votePill, item.userVoted && styles.votePillActive]}
										onPress={() => handleToggleVote(item.id)}
									>
										<Ionicons
											name={item.userVoted ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
											size={16}
											color={item.userVoted ? brand.colors.primary : brand.colors.inkSoft}
										/>
										<Text style={[styles.votePillText, item.userVoted && styles.votePillTextActive]}>
											{item.votes}
										</Text>
									</Pressable>
								</View>
							))}
						</View>

						{/* Propose Feature Input */}
						<View style={styles.card}>
							<Text style={styles.cardHeading}>Propose a New Feature</Text>
							<TextInput
								style={styles.newFeatureInput}
								placeholder="e.g. Audio flashcards playback while walking..."
								placeholderTextColor={brand.colors.inkSoft}
								value={newFeatureTitle}
								onChangeText={setNewFeatureTitle}
							/>
							<Pressable style={styles.submitBtn} onPress={handleSubmitFeature}>
								<Text style={styles.submitBtnText}>Submit to Roadmap</Text>
							</Pressable>
						</View>
					</View>
				)}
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
		marginBottom: 4
	},
	sectionDesc: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		lineHeight: 18,
		marginBottom: 12
	},
	faqList: {
		gap: 10
	},
	faqCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 18,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 16,
		...shadows.soft
	},
	faqQuestionRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 10
	},
	faqQuestionText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		flex: 1
	},
	faqAnswerText: {
		fontSize: 13,
		lineHeight: 20,
		color: brand.colors.inkSoft,
		marginTop: 10,
		borderTopWidth: 1,
		borderTopColor: brand.colors.border,
		paddingTop: 10
	},
	formSection: {
		gap: 10
	},
	fieldLabel: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft,
		textTransform: 'uppercase',
		letterSpacing: 0.8
	},
	inputArea: {
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		padding: 14,
		fontSize: 14,
		color: brand.colors.ink,
		textAlignVertical: 'top'
	},
	submitBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6
	},
	submitBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	featuresSection: {
		gap: 12
	},
	featureVotingList: {
		gap: 10
	},
	featureVoteCard: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		backgroundColor: brand.colors.surface,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14,
		...shadows.soft
	},
	featureItemTitle: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.ink,
		flex: 1
	},
	votePill: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 999
	},
	votePillActive: {
		backgroundColor: brand.colors.surfaceSoft,
		borderColor: brand.colors.primary
	},
	votePillText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.inkSoft
	},
	votePillTextActive: {
		color: brand.colors.primary
	},
	card: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		marginTop: 8,
		...shadows.soft
	},
	cardHeading: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 10
	},
	newFeatureInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: brand.colors.ink,
		marginBottom: 12
	}
})
