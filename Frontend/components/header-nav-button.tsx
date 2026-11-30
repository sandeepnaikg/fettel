import React from 'react'
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { router, type Href } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { shadows } from '@/constants/brand'
import { lightColors, workspaceColors, type SharedColors } from '@/constants/workspace-theme'
import { useAppColors } from '@/components/workspace-appearance'

type HeaderNavButtonProps = {
	icon?: React.ComponentProps<typeof Ionicons>['name']
	fallbackHref?: Href
	style?: StyleProp<ViewStyle>
}

export function HeaderNavButton({
	icon = 'close',
	fallbackHref = '/dashboard',
	style
}: HeaderNavButtonProps) {
	const colors = useAppColors()
	const styles = colors === workspaceColors ? workspaceStyles : lightStyles
	const handlePress = () => {
		if (router.canGoBack()) {
			router.back()
			return
		}

		router.replace(fallbackHref)
	}

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={icon === 'close' ? 'Close' : 'Back'}
			onPress={handlePress}
			style={[styles.button, style]}
		>
			<Ionicons name={icon} size={22} color={colors.ink} />
		</Pressable>
	)
}

const makeStyles = (colors: SharedColors) => StyleSheet.create({
	button: {
		width: 42,
		height: 42,
		borderRadius: 21,
		backgroundColor: colors === workspaceColors ? colors.surfaceSoft : 'rgba(255,255,255,0.8)',
		alignItems: 'center',
		justifyContent: 'center',
		...(colors === workspaceColors ? { borderWidth: 1, borderColor: colors.border } : shadows.soft)
	}
})

const lightStyles = makeStyles(lightColors)
const workspaceStyles = makeStyles(workspaceColors)
