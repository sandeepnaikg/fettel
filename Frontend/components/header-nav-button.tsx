import React from 'react'
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { brand, shadows } from '@/constants/brand'

type HeaderNavButtonProps = {
	icon?: React.ComponentProps<typeof Ionicons>['name']
	fallbackHref?: Href
	style?: StyleProp<ViewStyle>
}

export function HeaderNavButton({
	icon = 'close',
	fallbackHref = '/(tabs)',
	style
}: HeaderNavButtonProps) {
	const handlePress = () => {
		if (router.canGoBack()) {
			router.back()
			return
		}

		router.replace(fallbackHref)
	}

	return (
		<Pressable onPress={handlePress} style={[styles.button, style]}>
			<Ionicons name={icon} size={22} color={brand.colors.ink} />
		</Pressable>
	)
}

const styles = StyleSheet.create({
	button: {
		width: 42,
		height: 42,
		borderRadius: 21,
		backgroundColor: 'rgba(255,255,255,0.8)',
		alignItems: 'center',
		justifyContent: 'center',
		...shadows.soft
	}
})
