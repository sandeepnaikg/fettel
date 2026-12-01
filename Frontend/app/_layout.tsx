import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { Stack, router, useGlobalSearchParams, useRootNavigationState, useSegments, type Href } from 'expo-router'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import 'react-native-reanimated'
import '../polyfills'

import { brand } from '@/constants/brand'
import { workspaceColors } from '@/constants/workspace-theme'
import { addNotificationResponseListener, installNotificationHandler } from '@/lib/notifications'
import { getStoredOnboardingComplete } from '@/lib/onboarding-state'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { AppProvider, useAppContext } from '../context/AppContext'
import { MarketProvider } from '../context/MarketContext'
import { TutorialOverlay } from '@/components/tutorial-overlay'
import { ErrorBoundary } from '@/components/error-boundary'
import { WorkspaceAppearance } from '@/components/workspace-appearance'

const customDarkTheme = {
	...DarkTheme,
	colors: {
		...DarkTheme.colors,
		background: brand.colors.canvas,
		card: brand.colors.surface,
		text: brand.colors.ink,
		primary: brand.colors.primary,
		border: brand.colors.border
	}
}

const customDefaultTheme = {
	...DefaultTheme,
	colors: {
		...DefaultTheme.colors,
		background: brand.colors.canvas,
		card: brand.colors.surface,
		text: brand.colors.ink,
		primary: brand.colors.primary,
		border: brand.colors.border
	}
}

export const unstable_settings = {
	anchor: 'index'
}

const onboardingRoutes = new Set(['auth', 'permissions', 'contract', 'manifestation', 'pillars', 'carousel'])
const guestRoutes = new Set(['revision-challenge'])
const workspaceRoutes = new Set([
	'(tabs)', 'modal', 'settings', 'flashcards', 'flashcard-decks', 'planner', 'calendar', 'study-library',
	'exam-tracker', 'past-paper', 'achievements', 'community', 'accountability', 'wellbeing', 'notes-library',
	'weekly-report', 'mentor-dashboard', 'content-library', 'paywall', 'referral', 'backup-sync',
	'keep-alive', 'whats-new', 'help-center', 'privacy-about', 'profile', ...guestRoutes,
])
const launchScreenDuration = 900

function InitialRedirect() {
	const [segment] = useSegments()
	const navigationKey = useRootNavigationState()?.key
	const hasHandledLaunchRef = useRef(false)

	useEffect(() => {
		if (!navigationKey) return

		let active = true
		const checkOnboarding = async () => {
			const complete = await getStoredOnboardingComplete()
			if (!active) return

			const isLaunch = !hasHandledLaunchRef.current
			hasHandledLaunchRef.current = true

			if (isLaunch && complete && segment === undefined) {
				router.replace('/dashboard')
			} else if (!complete && segment !== undefined && !onboardingRoutes.has(segment) && !guestRoutes.has(segment)) {
				router.replace('/')
			}
		}
		void checkOnboarding()
		return () => {
			active = false
		}
	}, [segment, navigationKey])

	return null
}

function NotificationBridge() {
	useEffect(() => {
		let unsubscribe: (() => void) | undefined

		installNotificationHandler().catch(() => {})
		addNotificationResponseListener((route) => {
			if (route) {
				router.push(route as Href)
			}
		})
			.then((cleanup) => {
				unsubscribe = cleanup
			})
			.catch(() => {})

		return () => {
			unsubscribe?.()
		}
	}, [])

	return null
}

function RootLayoutContent() {
	const { from } = useGlobalSearchParams<{ from?: string }>()
	const colorScheme = useColorScheme()
	const [segment] = useSegments()
	const { tutorialOverlayVisible, dismissTutorial, themeMode } = useAppContext()
	const [isLaunching, setIsLaunching] = useState(true)

	useEffect(() => {
		const timer = setTimeout(() => setIsLaunching(false), launchScreenDuration)
		return () => clearTimeout(timer)
	}, [])

	const isDark = themeMode === 'dark' || (themeMode === 'system' && colorScheme === 'dark')
	const onWorkspace = (segment !== undefined && workspaceRoutes.has(segment)) || (segment === 'permissions' && from === 'settings')
	const navigationTheme = onWorkspace || isDark ? customDarkTheme : customDefaultTheme
	const activeTheme = onWorkspace ? {
		...navigationTheme,
		colors: {
			...navigationTheme.colors,
			background: workspaceColors.canvas,
			card: workspaceColors.canvas,
			text: workspaceColors.ink,
			primary: workspaceColors.primary,
			border: workspaceColors.border
		}
	} : navigationTheme

	return (
		<ThemeProvider value={activeTheme}>
			<WorkspaceAppearance.Provider value={onWorkspace}>
				<View style={styles.fill}>
					<View
						style={styles.fill}
						pointerEvents={isLaunching ? 'none' : 'auto'}
						accessibilityElementsHidden={isLaunching}
						importantForAccessibility={isLaunching ? 'no-hide-descendants' : 'auto'}
						aria-hidden={isLaunching || undefined}
					>
						<InitialRedirect />
						<NotificationBridge />
						<Stack>
							<Stack.Screen name="index" options={{ headerShown: false }} />
							<Stack.Screen name="contract" options={{ headerShown: false }} />
							<Stack.Screen name="pillars" options={{ headerShown: false }} />
							<Stack.Screen name="manifestation" options={{ headerShown: false }} />
							<Stack.Screen name="carousel" options={{ headerShown: false }} />
							<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
							<Stack.Screen name="modal" options={{ presentation: 'modal', headerShown: false, contentStyle: { backgroundColor: workspaceColors.canvas } }} />
							<Stack.Screen name="focus" options={{ headerShown: false }} />
							<Stack.Screen name="block-mode" options={{ headerShown: false }} />
							<Stack.Screen name="flashcards" options={{ headerShown: false }} />
							<Stack.Screen name="settings" options={{ presentation: 'modal', headerShown: false }} />

							{/* Phase 2: Essential screens */}
							<Stack.Screen name="auth" options={{ headerShown: false }} />
							<Stack.Screen name="permissions" options={{ headerShown: false }} />
							<Stack.Screen name="profile" options={{ headerShown: false }} />
							<Stack.Screen name="planner" options={{ headerShown: false }} />
							<Stack.Screen name="notes-library" options={{ headerShown: false }} />
							<Stack.Screen name="backup-sync" options={{ headerShown: false }} />
							<Stack.Screen name="privacy-about" options={{ headerShown: false }} />

							{/* Phase 3: Engagement screens */}
							<Stack.Screen name="achievements" options={{ headerShown: false }} />
							<Stack.Screen name="exam-tracker" options={{ headerShown: false }} />
							<Stack.Screen name="past-paper" options={{ headerShown: false }} />
							<Stack.Screen name="calendar" options={{ headerShown: false }} />
							<Stack.Screen name="community" options={{ headerShown: false }} />
							<Stack.Screen name="accountability" options={{ headerShown: false }} />
							<Stack.Screen name="weekly-report" options={{ headerShown: false }} />
							<Stack.Screen name="flashcard-decks" options={{ headerShown: false }} />
							<Stack.Screen name="wellbeing" options={{ headerShown: false }} />

							{/* Phase 4: Scale screens */}
							<Stack.Screen name="paywall" options={{ presentation: 'modal', headerShown: false }} />
							<Stack.Screen name="mentor-dashboard" options={{ headerShown: false }} />
							<Stack.Screen name="content-library" options={{ headerShown: false }} />
							<Stack.Screen name="study-library" options={{ headerShown: false }} />
							<Stack.Screen name="revision-challenge" options={{ headerShown: false }} />
							<Stack.Screen name="referral" options={{ headerShown: false }} />
							<Stack.Screen name="help-center" options={{ headerShown: false }} />

							{/* System Reliability & Release */}
							<Stack.Screen name="keep-alive" options={{ headerShown: false }} />
							<Stack.Screen name="whats-new" options={{ headerShown: false }} />
						</Stack>
						<TutorialOverlay visible={tutorialOverlayVisible && !guestRoutes.has(segment ?? '')} onClose={dismissTutorial} />
					</View>
					<StatusBar style={onWorkspace ? 'light' : 'dark'} />
					{isLaunching && (
						<View style={styles.launchScreen} accessibilityViewIsModal>
							<StatusBar style="light" />
							<LinearGradient
								colors={[workspaceColors.surfaceRaised, workspaceColors.canvas, workspaceColors.canvas]}
								locations={[0, 0.62, 1]}
								style={StyleSheet.absoluteFill}
								pointerEvents="none"
							/>
							<Image
								source={require('../assets/images/launch-mark.png')}
								style={styles.launchMark}
								contentFit="contain"
								accessible
								accessibilityLabel={brand.name}
							/>
						</View>
					)}
				</View>
			</WorkspaceAppearance.Provider>
		</ThemeProvider>
	)
}

const styles = StyleSheet.create({
	fill: {
		flex: 1
	},
	launchScreen: {
		...StyleSheet.absoluteFill,
		zIndex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: workspaceColors.canvas
	},
	launchMark: {
		width: 184,
		height: 184
	}
})

export default function RootLayout() {
	return (
		<ErrorBoundary>
			<AppProvider>
				<MarketProvider>
					<RootLayoutContent />
				</MarketProvider>
			</AppProvider>
		</ErrorBoundary>
	)
}
