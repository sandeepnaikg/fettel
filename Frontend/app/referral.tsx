import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Share } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function ReferralScreen() {
	const referralCode = 'SAGE-ALEX-2026'
	const referralLink = 'https://sagemode.app/invite/SAGE-ALEX-2026'

	const [friendsCount, setFriendsCount] = useState(3)
	const monthsEarned = friendsCount

	const handleShare = async () => {
		try {
			await Share.share({
				message: `Join me on Sage Mode to block distractions and master study focus! Use my code ${referralCode} for 1 Month of Sage Pro free: ${referralLink}`,
				title: 'Sage Mode Invite'
			})
		} catch {
			Alert.alert('Invite Ready', 'Your invite link is copied and ready to share.')
		}
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Referral & Rewards</Text>
				<View style={{ width: 42 }} />
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Hero Card */}
				<View style={styles.heroCard}>
					<View style={styles.heroIconCircle}>
						<Ionicons name="gift-outline" size={32} color={brand.colors.primary} />
					</View>
					<Text style={styles.heroTitle}>Give 1 Month Free, Get 1 Month Free</Text>
					<Text style={styles.heroDesc}>
						Invite friends preparing for competitive exams or high-stakes study. When they join Sage Mode with your code, both of you unlock 1 month of Sage Mode Pro.
					</Text>

					<View style={styles.codeBox}>
						<Text style={styles.codeText}>{referralCode}</Text>
					</View>

					<Pressable style={styles.shareBtn} onPress={handleShare}>
						<Ionicons name="share-social-outline" size={18} color={brand.colors.ink} />
						<Text style={styles.shareBtnText}>Share Referral Link</Text>
					</Pressable>
				</View>

				{/* Rewards Tracker */}
				<View style={styles.card}>
					<Text style={styles.cardTitle}>Your Referral Rewards</Text>
					<View style={styles.statsRow}>
						<View style={styles.statBox}>
							<Text style={styles.statValue}>{friendsCount}</Text>
							<Text style={styles.statLabel}>FRIENDS JOINED</Text>
						</View>
						<View style={styles.statDivider} />
						<View style={styles.statBox}>
							<Text style={styles.statValue}>{monthsEarned} Months</Text>
							<Text style={styles.statLabel}>PRO ACCESS EARNED</Text>
						</View>
					</View>

					{/* Milestone Progress */}
					<Text style={styles.milestoneHeading}>Next Reward: Sage Founder Badge</Text>
					<View style={styles.track}>
						<View style={[styles.fill, { width: `${(friendsCount / 5) * 100}%` }]} />
					</View>
					<Text style={styles.milestoneFootnote}>{friendsCount} of 5 friends invited (2 more needed)</Text>
				</View>

				{/* How it Works */}
				<View style={styles.card}>
					<Text style={styles.cardTitle}>How Referral Works</Text>
					<View style={styles.stepsList}>
						<View style={styles.stepRow}>
							<View style={styles.stepNum}>
								<Text style={styles.stepNumText}>1</Text>
							</View>
							<Text style={styles.stepText}>Share your personalized link via WhatsApp, Telegram, or text.</Text>
						</View>
						<View style={styles.stepRow}>
							<View style={styles.stepNum}>
								<Text style={styles.stepNumText}>2</Text>
							</View>
							<Text style={styles.stepText}>Your friend downloads Sage Mode and completes their first focus block.</Text>
						</View>
						<View style={styles.stepRow}>
							<View style={styles.stepNum}>
								<Text style={styles.stepNumText}>3</Text>
							</View>
							<Text style={styles.stepText}>Both accounts instantly receive 30 days of free Pro access credit.</Text>
						</View>
					</View>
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
		padding: 22,
		alignItems: 'center',
		...shadows.soft
	},
	heroIconCircle: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12
	},
	heroTitle: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.ink,
		textAlign: 'center',
		marginBottom: 6
	},
	heroDesc: {
		fontSize: 13,
		lineHeight: 19,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		marginBottom: 16
	},
	codeBox: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 20,
		paddingVertical: 10,
		marginBottom: 16
	},
	codeText: {
		fontSize: 18,
		fontWeight: '900',
		color: brand.colors.primary,
		letterSpacing: 2
	},
	shareBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 24,
		paddingVertical: 14,
		borderRadius: 16,
		...shadows.soft
	},
	shareBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	},
	card: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		...shadows.soft
	},
	cardTitle: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 12
	},
	statsRow: {
		flexDirection: 'row',
		backgroundColor: brand.colors.canvas,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 14,
		marginBottom: 14
	},
	statBox: {
		flex: 1,
		alignItems: 'center'
	},
	statValue: {
		fontSize: 20,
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
	statDivider: {
		width: 1,
		height: '100%',
		backgroundColor: brand.colors.border
	},
	milestoneHeading: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.ink,
		marginBottom: 6
	},
	track: {
		height: 6,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 3,
		overflow: 'hidden'
	},
	fill: {
		height: '100%',
		backgroundColor: brand.colors.primary
	},
	milestoneFootnote: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		marginTop: 6
	},
	stepsList: {
		gap: 12
	},
	stepRow: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 10
	},
	stepNum: {
		width: 24,
		height: 24,
		borderRadius: 12,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	stepNumText: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.primary
	},
	stepText: {
		flex: 1,
		fontSize: 13,
		lineHeight: 19,
		color: brand.colors.inkSoft
	}
})
