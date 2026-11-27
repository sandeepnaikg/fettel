import React, { useEffect, useRef } from 'react'
import { Animated, Pressable, StyleSheet, Text, Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { brand, shadows } from '@/constants/brand'

interface QuickAddFabProps {
	bottomOffset?: number
	visible?: boolean
}

export function QuickAddFab({ bottomOffset = 90, visible = true }: QuickAddFabProps) {
	const isAndroid = Platform.OS === 'android'
	const translateY = useRef(new Animated.Value(visible ? 0 : 70)).current
	const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current

	useEffect(() => {
		Animated.parallel([
			Animated.spring(translateY, {
				toValue: visible ? 0 : 70,
				useNativeDriver: true,
				friction: 8,
				tension: 50
			}),
			Animated.timing(opacity, {
				toValue: visible ? 1 : 0,
				duration: 200,
				useNativeDriver: true
			})
		]).start()
	}, [visible, translateY, opacity])

	return (
		<Animated.View
			pointerEvents={visible ? 'auto' : 'none'}
			style={[
				styles.fabContainer,
				{
					bottom: isAndroid ? bottomOffset : bottomOffset + 6,
					opacity,
					transform: [{ translateY }]
				}
			]}
		>
			<Pressable
				style={styles.fab}
				onPress={() => router.push('/modal')}
				accessibilityLabel="Quick add task"
			>
				<Ionicons name="add" size={26} color={brand.colors.ink} />
				<Text style={styles.fabLabel}>Add Task</Text>
			</Pressable>
		</Animated.View>
	)
}

const styles = StyleSheet.create({
	fabContainer: {
		position: 'absolute',
		right: 18,
		zIndex: 99
	},
	fab: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: brand.colors.primary,
		paddingHorizontal: 16,
		paddingVertical: 12,
		borderRadius: 999,
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.6)',
		...shadows.card
	},
	fabLabel: {
		color: brand.colors.ink,
		fontSize: 13,
		fontWeight: '800',
		letterSpacing: 0.2
	}
})
