import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { workspaceColors as colors } from '@/constants/workspace-theme'

export function TakeResetShortcut({ source = 'dashboard', onOpen }: {
	source?: 'dashboard' | 'pomodoro' | 'rhythms'
	onOpen?: () => void
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel="Take a reset"
			accessibilityHint="Choose a short break from your studies"
			onPress={() => {
				onOpen?.()
				router.push({ pathname: '/wellbeing', params: { section: 'reset', source } })
			}}
			style={({ pressed }) => [styles.button, pressed && styles.pressed]}
		>
			<View style={styles.icon}>
				<Ionicons name="leaf-outline" size={19} color={colors.primary} accessible={false} />
			</View>
			<View style={styles.copy}>
				<Text style={styles.label}>Take a reset</Text>
				<Text style={styles.detail}>Breathing, movement and quiet breaks</Text>
			</View>
			<Ionicons name="chevron-forward" size={16} color={colors.inkSoft} accessible={false} />
		</Pressable>
	)
}

const styles = StyleSheet.create({
	button: {
		minHeight: 56, borderRadius: 17, borderWidth: 1, borderColor: colors.border,
		backgroundColor: colors.surface, paddingHorizontal: 13, paddingVertical: 10, gap: 10,
		flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch',
	},
	icon: {
		width: 34, height: 34, borderRadius: 10,
		backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center',
	},
	copy: { flex: 1, minWidth: 0, gap: 2 },
	pressed: { backgroundColor: colors.surfaceRaised },
	label: { color: colors.ink, fontSize: 14, fontWeight: '700' },
	detail: { color: colors.inkSoft, fontSize: 12, lineHeight: 17 },
})
