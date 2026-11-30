import React from 'react'
import { View, Text, StyleSheet, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { shadows } from '@/constants/brand'
import { lightColors, workspaceColors, type SharedColors } from '@/constants/workspace-theme'
import { useAppColors } from '@/components/workspace-appearance'

interface EmptyStateProps {
	icon?: React.ComponentProps<typeof Ionicons>['name']
	title: string
	description: string
	actionLabel?: string
	onAction?: () => void
}

export function EmptyState({
	icon = 'folder-open-outline',
	title,
	description,
	actionLabel,
	onAction
}: EmptyStateProps) {
	const colors = useAppColors()
	const styles = colors === workspaceColors ? workspaceStyles : lightStyles
	return (
		<View style={styles.container}>
			<View style={styles.iconCircle}>
				<Ionicons name={icon} size={32} color={colors.primary} />
			</View>
			<Text style={styles.title}>{title}</Text>
			<Text style={styles.description}>{description}</Text>
			{actionLabel && onAction ? (
				<Pressable style={styles.actionBtn} onPress={onAction}>
					<Text style={styles.actionBtnText}>{actionLabel}</Text>
				</Pressable>
			) : null}
		</View>
	)
}

const makeStyles = (colors: SharedColors) => StyleSheet.create({
	container: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 36,
		paddingHorizontal: 24,
		backgroundColor: colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: colors.border,
		marginVertical: 12,
		...shadows.soft
	},
	iconCircle: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 16
	},
	title: {
		fontSize: 18,
		fontWeight: '800',
		color: colors.ink,
		textAlign: 'center',
		marginBottom: 6
	},
	description: {
		fontSize: 14,
		color: colors.inkSoft,
		textAlign: 'center',
		lineHeight: 20,
		maxWidth: 280,
		marginBottom: 16
	},
	actionBtn: {
		backgroundColor: colors.primary,
		paddingHorizontal: 20,
		paddingVertical: 12,
		borderRadius: 999,
		alignItems: 'center',
		justifyContent: 'center'
	},
	actionBtnText: {
		color: colors.onPrimary,
		fontSize: 14,
		fontWeight: '700'
	}
})

const lightStyles = makeStyles(lightColors)
const workspaceStyles = makeStyles(workspaceColors)
