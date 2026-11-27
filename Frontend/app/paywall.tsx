import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

const PRO_FEATURES = [
	'Hardware Nuclear Shield on all apps & sites',
	'Unlimited AI Task Breakdown & Subtasks',
	'Multi-Deck Spaced Repetition Flashcards',
	'Live 24/7 Co-Focus Rooms & Study Buddies',
	'End-to-End Cloud Backup & Two-Way Sync',
	'Weekly Analytics, Heatmaps & PDF Export'
]

export default function PaywallScreen() {
	const [billingCycle, setBillingCycle] = useState<'annual' | 'monthly'>('annual')
	const [isLoading, setIsLoading] = useState(false)

	const handleSubscribe = () => {
		setIsLoading(true)
		setTimeout(() => {
			setIsLoading(false)
			Alert.alert(
				'Sage Mode Pro Activated! 🌟',
				'Your 7-day free trial is now active. All pro features have been unlocked.',
				[{ text: 'Start Studying', onPress: () => router.replace('/(tabs)') }]
			)
		}, 800)
	}

	const handleRestore = () => {
		Alert.alert('Purchases Restored', 'No active subscription found for this Google/Apple ID.')
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="close" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Sage Mode Pro</Text>
				<Pressable onPress={handleRestore} style={styles.restoreBtn}>
					<Text style={styles.restoreBtnText}>Restore</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{/* Top Hero Pill */}
				<View style={styles.heroBadge}>
					<Ionicons name="sparkles" size={24} color={brand.colors.primary} />
					<Text style={styles.heroTitle}>Unlock Your Maximum Focus Potential</Text>
					<Text style={styles.heroSubtitle}>
						Join serious candidates who eliminated 4+ hours of daily screen distraction with Sage Mode Pro.
					</Text>
				</View>

				{/* Billing Cycle Toggle */}
				<View style={styles.billingToggleRow}>
					<Pressable
						style={[styles.billingOption, billingCycle === 'annual' && styles.billingOptionActive]}
						onPress={() => setBillingCycle('annual')}
					>
						<View style={styles.discountBadge}>
							<Text style={styles.discountText}>SAVE 50%</Text>
						</View>
						<Text style={[styles.billingTitle, billingCycle === 'annual' && styles.billingTitleActive]}>
							Annual Access
						</Text>
						<Text style={styles.billingPrice}>$4.99 / mo</Text>
						<Text style={styles.billingBilled}>Billed $59.99/year</Text>
					</Pressable>

					<Pressable
						style={[styles.billingOption, billingCycle === 'monthly' && styles.billingOptionActive]}
						onPress={() => setBillingCycle('monthly')}
					>
						<Text style={[styles.billingTitle, billingCycle === 'monthly' && styles.billingTitleActive]}>
							Monthly
						</Text>
						<Text style={styles.billingPrice}>$9.99 / mo</Text>
						<Text style={styles.billingBilled}>Cancel anytime</Text>
					</Pressable>
				</View>

				{/* Features Comparison Card */}
				<View style={styles.card}>
					<Text style={styles.featuresHeading}>Everything Included in Pro</Text>

					{PRO_FEATURES.map((feature) => (
						<View key={feature} style={styles.featureRow}>
							<View style={styles.checkIconCircle}>
								<Ionicons name="checkmark" size={14} color={brand.colors.primary} />
							</View>
							<Text style={styles.featureText}>{feature}</Text>
						</View>
					))}
				</View>

				{/* CTA Button */}
				<Pressable
					style={[styles.ctaBtn, isLoading && { opacity: 0.7 }]}
					onPress={handleSubscribe}
					disabled={isLoading}
				>
					<Text style={styles.ctaBtnText}>
						{isLoading ? 'Processing...' : 'Start 7-Day Free Trial'}
					</Text>
					<Text style={styles.ctaSubText}>
						Then {billingCycle === 'annual' ? '$59.99/year' : '$9.99/month'} • Cancel anytime in Store
					</Text>
				</Pressable>

				<Text style={styles.legalDisclaimer}>
					By starting your trial, you agree to Sage Mode Terms of Service. Payment will be charged to your store account at the end of the trial unless cancelled 24 hours prior.
				</Text>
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
	restoreBtn: {
		paddingHorizontal: 8,
		paddingVertical: 4
	},
	restoreBtnText: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 48,
		gap: 14
	},
	heroBadge: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		alignItems: 'center',
		...shadows.soft
	},
	heroTitle: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink,
		textAlign: 'center',
		marginTop: 8,
		marginBottom: 6
	},
	heroSubtitle: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		lineHeight: 19
	},
	billingToggleRow: {
		flexDirection: 'row',
		gap: 12
	},
	billingOption: {
		flex: 1,
		backgroundColor: brand.colors.surface,
		borderWidth: 1.5,
		borderColor: brand.colors.border,
		borderRadius: 20,
		padding: 16,
		alignItems: 'center',
		position: 'relative',
		...shadows.soft
	},
	billingOptionActive: {
		borderColor: brand.colors.primary,
		backgroundColor: 'rgba(45, 190, 142, 0.08)'
	},
	discountBadge: {
		position: 'absolute',
		top: -10,
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 8,
		paddingVertical: 3,
		borderRadius: 999
	},
	discountText: {
		fontSize: 9,
		fontWeight: '900',
		color: brand.colors.ink,
		letterSpacing: 0.5
	},
	billingTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		marginBottom: 4,
		marginTop: 4
	},
	billingTitleActive: {
		color: brand.colors.ink
	},
	billingPrice: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 2
	},
	billingBilled: {
		fontSize: 11,
		color: brand.colors.inkSoft
	},
	card: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		...shadows.soft
	},
	featuresHeading: {
		fontSize: 15,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 14
	},
	featureRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		marginBottom: 12
	},
	checkIconCircle: {
		width: 24,
		height: 24,
		borderRadius: 12,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center'
	},
	featureText: {
		fontSize: 13,
		fontWeight: '600',
		color: brand.colors.ink,
		flex: 1
	},
	ctaBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 16,
		borderRadius: 18,
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.card
	},
	ctaBtnText: {
		fontSize: 16,
		fontWeight: '900',
		color: brand.colors.ink
	},
	ctaSubText: {
		fontSize: 11,
		fontWeight: '700',
		color: brand.colors.ink,
		marginTop: 3,
		opacity: 0.85
	},
	legalDisclaimer: {
		fontSize: 11,
		lineHeight: 16,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		paddingHorizontal: 8
	}
})
