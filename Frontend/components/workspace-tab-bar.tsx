import { useEffect, useState, type ComponentProps } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { useLinkBuilder } from 'expo-router/react-navigation'
import Animated, {
	Easing,
	useAnimatedProps,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withTiming,
	type SharedValue
} from 'react-native-reanimated'
import Svg, { Path } from 'react-native-svg'

import { HapticTab } from '@/components/haptic-tab'
import { workspaceColors as colors } from '@/constants/workspace-theme'
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible'

export const workspaceTabBarHeight = 76

const bubbleSize = 34
const railTop = 17
const railBottom = workspaceTabBarHeight - 1
const AnimatedPath = Animated.createAnimatedComponent(Path)

type IconName = ComponentProps<typeof Ionicons>['name']
const icons: Record<string, { active: IconName; inactive: IconName }> = {
	dashboard: { active: 'grid', inactive: 'grid-outline' },
	rhythms: { active: 'calendar', inactive: 'calendar-outline' },
	apps: { active: 'shield', inactive: 'shield-outline' },
	pomodoro: { active: 'timer', inactive: 'timer-outline' },
	stats: { active: 'bar-chart', inactive: 'bar-chart-outline' },
	'ai-chat': { active: 'chatbubble-ellipses', inactive: 'chatbubble-ellipses-outline' }
}

function railPath(width: number, slotWidth: number, position: number) {
	'worklet'
	const halfNotch = Math.min(29, slotWidth / 2 - 2)
	const center = (position + 0.5) * slotWidth
	const left = center - halfNotch
	const right = center + halfNotch
	const leftCorner = Math.min(20, left)
	const rightCorner = Math.min(20, width - right)
	const floor = 41

	return [
		`M ${leftCorner} ${railTop} H ${left}`,
		`C ${left + halfNotch * 0.58} ${railTop} ${center - halfNotch * 0.86} ${floor} ${center} ${floor}`,
		`C ${center + halfNotch * 0.86} ${floor} ${right - halfNotch * 0.58} ${railTop} ${right} ${railTop}`,
		`H ${width - rightCorner} Q ${width} ${railTop} ${width} ${railTop + 20}`,
		`V ${railBottom - 19} Q ${width} ${railBottom} ${width - 19} ${railBottom}`,
		`H 19 Q 0 ${railBottom} 0 ${railBottom - 19} V ${railTop + 20}`,
		`Q 0 ${railTop} ${leftCorner} ${railTop} Z`
	].join(' ')
}

function TabOutline({ index, icon, position }: { index: number; icon: IconName; position: SharedValue<number> }) {
	const style = useAnimatedStyle(() => ({
		opacity: Math.min(1, Math.abs(position.get() - index) * 1.5)
	}))

	return (
		<Animated.View style={[styles.outline, style]} aria-hidden>
			<Ionicons name={icon} size={20} color={colors.inkSoft} />
		</Animated.View>
	)
}

export function WorkspaceTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
	const [barWidth, setBarWidth] = useState(320)
	const { buildHref } = useLinkBuilder()
	const keyboardVisible = useKeyboardVisible()
	const reduceMotion = useReducedMotion()
	const slotWidth = barWidth / state.routes.length
	const position = useSharedValue(state.index)
	const selectedRoute = state.routes[state.index]

	useEffect(() => {
		position.set(reduceMotion ? state.index : withTiming(state.index, {
			duration: 280,
			easing: Easing.out(Easing.cubic)
		}))
	}, [position, reduceMotion, state.index])

	const animatedPath = useAnimatedProps(() => ({
		d: railPath(barWidth, slotWidth, position.get())
	}))
	const bubbleStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: (position.get() + 0.5) * slotWidth - bubbleSize / 2 }]
	}))

	if (keyboardVisible) return null

	return (
		<View pointerEvents="box-none" style={[styles.position, { bottom: Math.max(8, insets.bottom) }]}>
			<View
				accessibilityRole="tablist"
				style={styles.bar}
				onLayout={({ nativeEvent }) => setBarWidth(nativeEvent.layout.width)}
			>
				<View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
					<Svg width={barWidth} height={workspaceTabBarHeight}>
						<AnimatedPath
							d={railPath(barWidth, slotWidth, state.index)}
							animatedProps={animatedPath}
							fill={colors.tabBar}
							stroke={colors.border}
							strokeWidth={1}
						/>
					</Svg>
					<Animated.View style={[styles.bubble, bubbleStyle]}>
						<Ionicons name={icons[selectedRoute.name]?.active ?? 'ellipse'} size={19} color={colors.onAction} />
					</Animated.View>
				</View>

				{state.routes.map((route, index) => {
					const { options } = descriptors[route.key]
					const focused = index === state.index
					const label = options.title ?? route.name
					const displayLabel = route.name === 'dashboard' && barWidth < 326 ? 'Home' : label
					const openTab = () => {
						const event = emitter.emit({
							type: 'tabPress',
							target: route.key,
							canPreventDefault: true
						})
						if (!focused && !event.defaultPrevented) {
							navigateToTab(route.key)
						}
					}

					return (
						<HapticTab
							key={route.key}
							href={buildHref(route.name, route.params)}
							role={Platform.OS === 'ios' ? 'button' : 'tab'}
							accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
							aria-selected={focused}
							testID={options.tabBarButtonTestID}
							onPress={openTab}
							onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
							style={styles.tab}
						>
							<TabOutline index={index} icon={icons[route.name]?.inactive ?? 'ellipse-outline'} position={position} />
							<Text numberOfLines={1} style={[styles.label, barWidth < 326 && styles.compactLabel, focused && styles.labelActive]}>
								{displayLabel}
							</Text>
						</HapticTab>
					)
				})}
			</View>
		</View>
	)
}

const styles = StyleSheet.create({
	position: {
		position: 'absolute',
		left: 12,
		right: 12,
		alignItems: 'center'
	},
	bar: {
		width: '100%',
		maxWidth: 560,
		flexDirection: 'row',
		height: workspaceTabBarHeight
	},
	bubble: {
		position: 'absolute',
		top: 2,
		left: 0,
		width: bubbleSize,
		height: bubbleSize,
		borderRadius: bubbleSize / 2,
		backgroundColor: colors.action,
		borderWidth: 1,
		borderColor: colors.primary,
		justifyContent: 'center',
		alignItems: 'center'
	},
	tab: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'flex-end',
		paddingBottom: 10,
		borderRadius: 17
	},
	outline: {
		position: 'absolute',
		top: 29
	},
	label: {
		color: colors.inkSoft,
		fontSize: 10,
		fontWeight: '600',
		textAlign: 'center'
	},
	compactLabel: { fontSize: 9 },
	labelActive: { color: colors.primary, fontWeight: '800' }
})
