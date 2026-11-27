import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable, Linking, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'

export default function PrivacyAboutScreen() {
	const [activeSection, setActiveSection] = useState<'privacy' | 'terms' | 'about'>('privacy')

	const openEmailSupport = () => {
		Linking.openURL('mailto:support@sagemode.app?subject=Sage%20Mode%20Inquiry').catch(() => {
			Alert.alert('Contact Support', 'You can write to us directly at support@sagemode.app')
		})
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>Privacy & About</Text>
				<View style={{ width: 42 }} />
			</View>

			<View style={styles.segmentedRow}>
				<Pressable
					style={[styles.segmentBtn, activeSection === 'privacy' && styles.segmentBtnActive]}
					onPress={() => setActiveSection('privacy')}
				>
					<Text style={[styles.segmentText, activeSection === 'privacy' && styles.segmentTextActive]}>
						Privacy Policy
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeSection === 'terms' && styles.segmentBtnActive]}
					onPress={() => setActiveSection('terms')}
				>
					<Text style={[styles.segmentText, activeSection === 'terms' && styles.segmentTextActive]}>
						Terms
					</Text>
				</Pressable>
				<Pressable
					style={[styles.segmentBtn, activeSection === 'about' && styles.segmentBtnActive]}
					onPress={() => setActiveSection('about')}
				>
					<Text style={[styles.segmentText, activeSection === 'about' && styles.segmentTextActive]}>
						About App
					</Text>
				</Pressable>
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				{activeSection === 'privacy' && (
					<>
						<View style={styles.card}>
							<View style={styles.badgeRow}>
								<Ionicons name="shield-checkmark" size={18} color={brand.colors.primary} />
								<Text style={styles.badgeText}>LOCAL-FIRST ARCHITECTURE</Text>
							</View>
							<Text style={styles.cardHeading}>Zero Unwanted Tracking</Text>
							<Text style={styles.bodyText}>
								Sage Mode is built on a local-first privacy standard. Your study notes, focus durations, and task lists remain encrypted on your device. We do not sell, trade, or share your study patterns with advertisers.
							</Text>
						</View>

						<View style={styles.card}>
							<Text style={styles.cardHeading}>Usage Data & Permissions Transparency</Text>
							<Text style={styles.bodyText}>
								To operate the real-time Focus Shield and block distracting apps, Sage Mode requests system Usage Access and Window Overlay permissions. This diagnostic information is strictly used locally on your device to trigger the shield barrier and calculate Focus Debt recovery. No private app content or messages are ever read or transmitted.
							</Text>
						</View>

						<View style={styles.card}>
							<Text style={styles.cardHeading}>Your Rights (GDPR & CCPA Compliant)</Text>
							<Text style={styles.bodyText}>
								You maintain complete ownership of your data. You can export your entire progress log to JSON or permanently delete your account and all associated cloud checkpoints at any time from the Profile tab.
							</Text>
						</View>
					</>
				)}

				{activeSection === 'terms' && (
					<>
						<View style={styles.card}>
							<Text style={styles.cardHeading}>Terms of Service</Text>
							<Text style={styles.bodyText}>
								By utilizing Sage Mode, you agree to commit to healthy study and screen-time management habits. The application provides digital accountability tools, distraction blocking, and revision workflows designed to enhance personal productivity.
							</Text>
						</View>

						<View style={styles.card}>
							<Text style={styles.cardHeading}>Emergency & System Integrity</Text>
							<Text style={styles.bodyText}>
								While Nuclear Mode restricts designated recreational apps, Sage Mode will never block critical system telephone dials, emergency SMS, or emergency medical hotlines. You remain in control of emergency exceptions.
							</Text>
						</View>
					</>
				)}

				{activeSection === 'about' && (
					<>
						<View style={styles.aboutHeroCard}>
							<View style={styles.aboutLogo}>
								<Ionicons name="sparkles" size={32} color={brand.colors.primary} />
							</View>
							<Text style={styles.aboutTitle}>Sage Mode</Text>
							<Text style={styles.aboutVersion}>Version 1.4.2 (Build 204)</Text>
							<Text style={styles.aboutTagline}>
								The distraction-free productivity & study operating system for serious scholars.
							</Text>
						</View>

						<View style={styles.card}>
							<Text style={styles.cardHeading}>Support & Feedback</Text>
							<Text style={styles.bodyText}>
								Have a bug to report or a feature you would love to see? Our developer team responds to all student inquiries within 24 hours.
							</Text>
							<Pressable style={styles.contactBtn} onPress={openEmailSupport}>
								<Ionicons name="mail-outline" size={18} color={brand.colors.ink} />
								<Text style={styles.contactBtnText}>support@sagemode.app</Text>
							</Pressable>
						</View>

						<View style={styles.card}>
							<Text style={styles.cardHeading}>Play Store & Legal Notice</Text>
							<Text style={styles.bodyText}>
								Sage Mode is an independent productivity suite. All third-party application icons and names (Instagram, TikTok, YouTube) are trademarks of their respective holders and are referenced strictly for local user blocking identification.
							</Text>
						</View>
					</>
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
		fontSize: 13,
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
	card: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 18,
		...shadows.soft
	},
	badgeRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		marginBottom: 8
	},
	badgeText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.primary,
		letterSpacing: 1
	},
	cardHeading: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 8
	},
	bodyText: {
		fontSize: 13,
		lineHeight: 20,
		color: brand.colors.inkSoft
	},
	aboutHeroCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 24,
		alignItems: 'center',
		...shadows.soft
	},
	aboutLogo: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12
	},
	aboutTitle: {
		fontSize: 22,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 4
	},
	aboutVersion: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.primary,
		marginBottom: 10
	},
	aboutTagline: {
		fontSize: 13,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		lineHeight: 19,
		maxWidth: 280
	},
	contactBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: brand.colors.surfaceSoft,
		borderRadius: 14,
		paddingVertical: 12,
		marginTop: 14
	},
	contactBtnText: {
		fontSize: 14,
		fontWeight: '700',
		color: brand.colors.ink
	}
})
