import React, { useState } from 'react'
import { Modal, View, Text, StyleSheet, Pressable, TextInput, Alert, Linking } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { logEvent } from '@/lib/analytics'
import { ENV } from '@/constants/env'

interface SessionRatingModalProps {
	visible: boolean
	durationMinutes: number
	onClose: () => void
}

const TAGS = ['Great Flow 🌊', 'Zero Distractions 🛡️', 'Mastered Topic 📚', 'Felt Challenging ⚡']

export function SessionRatingModal({ visible, durationMinutes, onClose }: SessionRatingModalProps) {
	const [rating, setRating] = useState(5)
	const [selectedTags, setSelectedTags] = useState<string[]>(['Great Flow 🌊'])
	const [feedbackText, setFeedbackText] = useState('')

	const toggleTag = (tag: string) => {
		setSelectedTags((prev) =>
			prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
		)
	}

	const handleSubmit = async () => {
		await logEvent('rating_submitted', {
			rating,
			tags: selectedTags,
			feedback: feedbackText.trim(),
			durationMinutes
		})

		onClose()

		if (rating === 5) {
			Alert.alert(
				'Thank You, Sage! 🌟',
				'Would you like to support Sage Mode with a quick review on Google Play?',
				[
					{ text: 'Maybe Later', style: 'cancel' },
					{
						text: 'Rate on Play Store',
						onPress: () => Linking.openURL(ENV.playStoreUrl).catch(() => {})
					}
				]
			)
		} else {
			Alert.alert('Feedback Noted', 'Your response has been saved to tailor future recommendations.')
		}
	}

	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
			<View style={styles.backdrop}>
				<View style={styles.card}>
					<View style={styles.topRow}>
						<View style={styles.badgePill}>
							<Text style={styles.badgePillText}>{durationMinutes} MIN SPRINT COMPLETE</Text>
						</View>
						<Pressable onPress={onClose} style={styles.closeBtn}>
							<Ionicons name="close" size={20} color={brand.colors.inkSoft} />
						</Pressable>
					</View>

					<Text style={styles.title}>How Was Your Focus Block?</Text>
					<Text style={styles.subtitle}>
						Calibrate your mental fatigue and flow score to optimize rest cycles.
					</Text>

					{/* 5-Star Row */}
					<View style={styles.starsRow}>
						{[1, 2, 3, 4, 5].map((star) => (
							<Pressable key={star} onPress={() => setRating(star)} style={styles.starTouch}>
								<Ionicons
									name={star <= rating ? 'star' : 'star-outline'}
									size={34}
									color={star <= rating ? '#f39c12' : brand.colors.border}
								/>
							</Pressable>
						))}
					</View>

					{/* Feedback Tags */}
					<View style={styles.tagsGrid}>
						{TAGS.map((tag) => {
							const isSelected = selectedTags.includes(tag)
							return (
								<Pressable
									key={tag}
									style={[styles.tagPill, isSelected && styles.tagPillActive]}
									onPress={() => toggleTag(tag)}
								>
									<Text style={[styles.tagText, isSelected && styles.tagTextActive]}>{tag}</Text>
								</Pressable>
							)
						})}
					</View>

					{/* Optional Note */}
					<TextInput
						style={styles.textInput}
						placeholder="Optional notes on what helped you lock in..."
						placeholderTextColor={brand.colors.inkSoft}
						value={feedbackText}
						onChangeText={setFeedbackText}
						multiline
					/>

					<Pressable style={styles.submitBtn} onPress={handleSubmit}>
						<Text style={styles.submitBtnText}>Save Reflection & Claim XP</Text>
					</Pressable>
				</View>
			</View>
		</Modal>
	)
}

const styles = StyleSheet.create({
	backdrop: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.65)',
		alignItems: 'center',
		justifyContent: 'center',
		padding: 20
	},
	card: {
		width: '100%',
		backgroundColor: brand.colors.surface,
		borderRadius: 28,
		padding: 22,
		...shadows.card
	},
	topRow: {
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
		fontSize: 10,
		fontWeight: '900',
		color: brand.colors.primary,
		letterSpacing: 0.6
	},
	closeBtn: {
		padding: 4
	},
	title: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 4
	},
	subtitle: {
		fontSize: 13,
		lineHeight: 18,
		color: brand.colors.inkSoft,
		marginBottom: 16
	},
	starsRow: {
		flexDirection: 'row',
		justifyContent: 'center',
		gap: 12,
		marginBottom: 16
	},
	starTouch: {
		padding: 4
	},
	tagsGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 8,
		marginBottom: 16
	},
	tagPill: {
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 12,
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	tagPillActive: {
		backgroundColor: brand.colors.primarySoft,
		borderColor: brand.colors.primary
	},
	tagText: {
		fontSize: 12,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	tagTextActive: {
		color: brand.colors.ink,
		fontWeight: '800'
	},
	textInput: {
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		padding: 12,
		fontSize: 13,
		color: brand.colors.ink,
		minHeight: 60,
		textAlignVertical: 'top',
		marginBottom: 16
	},
	submitBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 14,
		borderRadius: 16,
		alignItems: 'center'
	},
	submitBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	}
})

