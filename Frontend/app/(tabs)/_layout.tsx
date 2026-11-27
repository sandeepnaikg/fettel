import { Tabs } from 'expo-router'
import React from 'react'
import { Ionicons } from '@expo/vector-icons'
import { Platform } from 'react-native'

import { brand } from '@/constants/brand'

function TabIcon({
	focused,
	filledName,
	outlineName,
	color
}: {
	focused: boolean
	filledName: React.ComponentProps<typeof Ionicons>['name']
	outlineName: React.ComponentProps<typeof Ionicons>['name']
	color: string
}) {
	return (
		<Ionicons name={focused ? filledName : outlineName} size={22} color={color} style={{ marginBottom: -2 }} />
	)
}

export default function TabLayout() {
	const isAndroid = Platform.OS === 'android'

	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarActiveTintColor: brand.colors.primary,
				tabBarInactiveTintColor: brand.colors.inkSoft,
				tabBarStyle: {
					backgroundColor: brand.colors.tabBar,
					borderWidth: 1,
					borderColor: brand.colors.border,
					position: 'absolute',
					bottom: isAndroid ? 8 : 10,
					left: isAndroid ? 10 : 12,
					right: isAndroid ? 10 : 12,
					height: isAndroid ? 74 : 82,
					paddingBottom: isAndroid ? 8 : 10,
					paddingTop: isAndroid ? 6 : 8,
					borderRadius: isAndroid ? 22 : 26,
					overflow: 'hidden',
					shadowColor: brand.colors.shadow,
					shadowOffset: { width: 0, height: 8 },
					shadowOpacity: 0.2,
					shadowRadius: 16,
					elevation: 8
				},
				tabBarItemStyle: {
					paddingBottom: 0,
					borderRadius: isAndroid ? 14 : 16,
					marginHorizontal: isAndroid ? 1 : 2
				},
				tabBarLabelStyle: {
					fontSize: isAndroid ? 9 : 10,
					fontWeight: '700',
					letterSpacing: 0,
					marginBottom: 2
				}
			}}
		>
			<Tabs.Screen
				name="index"
				options={{
					title: 'Dashboard',
					tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
						<TabIcon focused={focused} filledName="grid" outlineName="grid-outline" color={color} />
					)
				}}
			/>
			<Tabs.Screen
				name="rhythms"
				options={{
					title: 'Rhythm',
					tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
						<TabIcon focused={focused} filledName="calendar" outlineName="calendar-outline" color={color} />
					)
				}}
			/>
			<Tabs.Screen
				name="apps"
				options={{
					title: 'Apps',
					tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
						<TabIcon focused={focused} filledName="shield" outlineName="shield-outline" color={color} />
					)
				}}
			/>
			<Tabs.Screen
				name="pomodoro"
				options={{
					title: 'Pomodoro',
					tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
						<TabIcon focused={focused} filledName="timer" outlineName="timer-outline" color={color} />
					)
				}}
			/>
			<Tabs.Screen
				name="stats"
				options={{
					title: 'Stats',
					tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
						<TabIcon focused={focused} filledName="bar-chart" outlineName="bar-chart-outline" color={color} />
					)
				}}
			/>
		</Tabs>
	)
}
