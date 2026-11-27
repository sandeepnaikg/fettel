import React from 'react'
import { View, Text, StyleSheet, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'

export type ErrorType = 'no-internet' | 'sync-failed' | 'permission-denied' | 'generic'

interface ErrorStateProps {
	type?: ErrorType
	title?: string
	message?: string
	onRetry?: () => void
	actionLabel?: string
}

export function ErrorState({
	type = 'generic',
	title,
	message,
	onRetry,
	actionLabel = 'Try again'
}: ErrorStateProps) {
	const getDetails = () => {
		switch (type) {
			case 'no-internet':
				return {
					icon: 'cloud-offline-outline' as const,
					defaultTitle: 'Offline Mode Active',
					defaultMessage: 'You are studying offline. Local sessions and cards continue to work seamlessly.'
				}
			case 'sync-failed':
				return {
					icon: 'sync-circle-outline' as const,
					defaultTitle: 'Sync Interrupted',
					defaultMessage: 'Unable to reach the Sage sync servers. Your changes are safely preserved on device.'
				}
			case 'permission-denied':
				return {
					icon: 'alert-circle-outline' as const,
					defaultTitle: 'Permission Required',
					defaultMessage: 'Real-time distraction shield requires system overlay and usage permissions to protect focus.'
				}
			default:
				return {
					icon: 'warning-outline' as const,
					defaultTitle: 'Something went wrong',
					defaultMessage: 'We encountered an unexpected glitch. Please try again in a moment.'
				}
		}
	}

	const details = getDetails()

	return (
		<View style={styles.container}>
			<View style={styles.iconCircle}>
				<Ionicons name={details.icon} size={32} color="#e74c3c" />
			</View>
			<Text style={styles.title}>{title || details.defaultTitle}</Text>
			<Text style={styles.description}>{message || details.defaultMessage}</Text>
			{onRetry ? (
				<Pressable style={styles.retryBtn} onPress={onRetry}>
					<Ionicons name="refresh" size={16} color={brand.colors.ink} />
					<Text style={styles.retryBtnText}>{actionLabel}</Text>
				</Pressable>
			) : null}
		</View>
	)
}

const styles = StyleSheet.create({
	container: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 32,
		paddingHorizontal: 24,
		backgroundColor: 'rgba(255, 245, 245, 0.9)',
		borderRadius: 24,
		borderWidth: 1,
		borderColor: 'rgba(231, 76, 60, 0.25)',
		marginVertical: 12,
		...shadows.soft
	},
	iconCircle: {
		width: 60,
		height: 60,
		borderRadius: 30,
		backgroundColor: 'rgba(231, 76, 60, 0.12)',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 14
	},
	title: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink,
		textAlign: 'center',
		marginBottom: 6
	},
	description: {
		fontSize: 14,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		lineHeight: 20,
		maxWidth: 290,
		marginBottom: 16
	},
	retryBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		paddingHorizontal: 20,
		paddingVertical: 11,
		borderRadius: 999
	},
	retryBtnText: {
		color: brand.colors.ink,
		fontSize: 13,
		fontWeight: '700'
	}
})
