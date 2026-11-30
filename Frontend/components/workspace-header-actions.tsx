import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

import { HeaderNavButton } from '@/components/header-nav-button'
import { workspaceColors as colors } from '@/constants/workspace-theme'

export function WorkspaceQuickAdd() {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel="Quick add task"
			onPress={() => router.push('/modal')}
			style={({ pressed }) => [styles.add, pressed && styles.pressed]}
		>
			<Ionicons name="add" size={22} color={colors.primary} />
		</Pressable>
	)
}

export function WorkspaceHeaderActions() {
	return (
		<View style={styles.row}>
			<WorkspaceQuickAdd />
			<HeaderNavButton icon="close" fallbackHref="/dashboard" />
		</View>
	)
}

const styles = StyleSheet.create({
	row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	add: {
		width: 42,
		height: 42,
		borderRadius: 21,
		backgroundColor: colors.primarySoft,
		borderWidth: 1,
		borderColor: colors.border,
		alignItems: 'center',
		justifyContent: 'center'
	},
	pressed: { backgroundColor: colors.surfaceRaised }
})
