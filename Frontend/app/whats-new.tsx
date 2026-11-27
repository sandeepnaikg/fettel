import React from 'react'
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'
import { ENV } from '@/constants/env'

const RELEASES = [
	{
		version: 'v1.1.0',
		date: 'October 2026',
		badge: 'Current Release',
		items: [
			{
				icon: 'battery-charging-outline' as const,
				title: 'Keep Sage Mode Alive Guide',
				description: 'Dedicated autostart and battery exemption instructions for Xiaomi, Samsung, Oppo, Vivo, and OnePlus devices.'
			},
			{
				icon: 'key-outline' as const,
				title: 'Emergency Shield Override',
				description: 'Costly 60-second cooldown mechanism allowing temporary 5-minute access to essential apps when unexpected emergencies strike.'
			},
			{
				icon: 'heart-outline' as const,
				title: 'Wellbeing Hub & Crisis Helplines',
				description: 'Integrated 4-4-4-4 Box Breathing, bedtime wind-down checklists, and verified 24/7 mental health emergency helplines.'
			},
			{
				icon: 'layers-outline' as const,
				title: 'Multi-Deck Spaced Repetition',
				description: 'Organize revision flashcards across independent subjects with per-deck mastery analytics and flip review.'
			},
			{
				icon: 'cloud-done-outline' as const,
				title: 'Offline-First Cloud Sync & Export',
				description: 'Every timer, streak, and syllabus item now functions with zero internet, syncing seamlessly whenever connection restores.'
			}
		]
	},
	{
		version: 'v1.0.0',
		date: 'September 2026',
		badge: 'Initial Launch',
		items: [
			{
				icon: 'sparkles-outline' as const,
				title: 'Phase 1 Foundation',
				description: 'Nuclear Mode Pomodoro timer, AI task breakdown, persona coaching, habit streak tracker, and app usage limits.'
			}
		]
	}
]

export default function WhatsNewScreen() {
	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/(tabs)" />
				<Text style={styles.headerTitle}>What’s New in Sage Mode</Text>
				<View style={{ width: 42 }} />
			</View>

			<ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
				<View style={styles.versionHero}>
					<Text style={styles.heroVersion}>{ENV.appVersion}</Text>
					<Text style={styles.heroTitle}>Enhanced Reliability & Study Science</Text>
					<Text style={styles.heroSub}>
						This update focuses on background survival across aggressive phone battery managers, spaced repetition revision, and strict store safety compliance.
					</Text>
				</View>

				{RELEASES.map((rel) => (
					<View key={rel.version} style={styles.releaseSection}>
						<View style={styles.releaseHeader}>
							<Text style={styles.releaseVersion}>{rel.version}</Text>
							<View style={styles.releaseBadge}>
								<Text style={styles.releaseBadgeText}>{rel.badge}</Text>
							</View>
							<Text style={styles.releaseDate}>{rel.date}</Text>
						</View>

						<View style={styles.releaseCard}>
							{rel.items.map((item, idx) => (
								<View key={idx} style={[styles.itemRow, idx < rel.items.length - 1 && styles.itemBorder]}>
									<View style={styles.itemIconWrap}>
										<Ionicons name={item.icon} size={20} color={brand.colors.primary} />
									</View>
									<View style={styles.itemCopy}>
										<Text style={styles.itemTitle}>{item.title}</Text>
										<Text style={styles.itemDesc}>{item.description}</Text>
									</View>
								</View>
							))}
						</View>
					</View>
				))}

				<Pressable style={styles.doneBtn} onPress={() => router.back()}>
					<Text style={styles.doneBtnText}>Continue Studying</Text>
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
		paddingBottom: 12
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 20,
		paddingTop: 10,
		paddingBottom: 40
	},
	versionHero: {
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		marginBottom: 20,
		...shadows.soft
	},
	heroVersion: {
		fontSize: 13,
		fontWeight: '900',
		color: brand.colors.primary,
		marginBottom: 4,
		letterSpacing: 0.5
	},
	heroTitle: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 8
	},
	heroSub: {
		fontSize: 13,
		lineHeight: 19,
		color: brand.colors.inkSoft
	},
	releaseSection: {
		marginBottom: 24
	},
	releaseHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 10
	},
	releaseVersion: {
		fontSize: 16,
		fontWeight: '800',
		color: brand.colors.ink
	},
	releaseBadge: {
		backgroundColor: brand.colors.surfaceSoft,
		paddingHorizontal: 8,
		paddingVertical: 3,
		borderRadius: 8
	},
	releaseBadgeText: {
		fontSize: 11,
		fontWeight: '800',
		color: brand.colors.primary
	},
	releaseDate: {
		fontSize: 12,
		color: brand.colors.inkSoft,
		marginLeft: 'auto'
	},
	releaseCard: {
		backgroundColor: brand.colors.surface,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 16,
		...shadows.soft
	},
	itemRow: {
		flexDirection: 'row',
		gap: 12,
		paddingVertical: 14
	},
	itemBorder: {
		borderBottomWidth: 1,
		borderBottomColor: brand.colors.border
	},
	itemIconWrap: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 2
	},
	itemCopy: {
		flex: 1
	},
	itemTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 4
	},
	itemDesc: {
		fontSize: 12,
		lineHeight: 17,
		color: brand.colors.inkSoft
	},
	doneBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 15,
		borderRadius: 16,
		alignItems: 'center',
		marginTop: 10
	},
	doneBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	}
})

