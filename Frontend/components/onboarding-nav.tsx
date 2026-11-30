import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Href } from 'expo-router'

import { HeaderNavButton } from '@/components/header-nav-button'

type OnboardingNavProps = {
	backHref: Href
	onSkip?: () => void
}

export function OnboardingNav({ backHref, onSkip }: OnboardingNavProps) {
	return (
		<View style={styles.header}>
			<HeaderNavButton icon="arrow-back" fallbackHref={backHref} />
			{onSkip && (
				<Pressable
					accessibilityRole="button"
					style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
					onPress={onSkip}
				>
					<Text style={styles.skipText}>Skip</Text>
				</Pressable>
			)}
		</View>
	)
}

const styles = StyleSheet.create({
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between'
	},
	skip: {
		minHeight: 44,
		justifyContent: 'center',
		paddingHorizontal: 15,
		borderRadius: 999,
		backgroundColor: 'rgba(9,14,37,0.56)',
		borderWidth: 1,
		borderColor: 'rgba(226,231,255,0.34)'
	},
	skipText: {
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '700'
	},
	pressed: {
		opacity: 0.8
	}
})
