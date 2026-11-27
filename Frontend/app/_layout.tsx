import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { Stack, router, usePathname, type Href } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState } from 'react'
import 'react-native-reanimated'
import '../polyfills'

import { brand } from '@/constants/brand'
import { addNotificationResponseListener, installNotificationHandler } from '@/lib/notifications'
import { getStoredOnboardingComplete } from '@/lib/onboarding-state'
import { useColorScheme } from '@/hooks/use-color-scheme'
import { AppProvider } from '../context/AppContext'
import { MarketProvider } from '../context/MarketContext'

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
	initialRouteName: 'index'
}

function InitialRedirect() {
	const pathname = usePathname()
	const [localOnboardingLoaded, setLocalOnboardingLoaded] = useState(false)
	const [hasLocalOnboarding, setHasLocalOnboarding] = useState(false)
	const hasHandledLaunchRef = useRef(false)

	const checkOnboarding = async () => {
		try {
			const value = await getStoredOnboardingComplete()
			setHasLocalOnboarding(value)
		} catch {
			setHasLocalOnboarding(false)
		} finally {
			setLocalOnboardingLoaded(true)
		}
	}

	useEffect(() => {
		checkOnboarding()
	}, [pathname])

	useEffect(() => {
		if (!localOnboardingLoaded) return

		const isPreAuthRoute =
			pathname === '/' ||
			pathname === '/auth' ||
			pathname === '/permissions' ||
			pathname === '/contract' ||
			pathname === '/manifestation' ||
			pathname === '/pillars' ||
			pathname === '/carousel'

		if (!hasHandledLaunchRef.current) {
			hasHandledLaunchRef.current = true
			if (hasLocalOnboarding && pathname === '/') {
				router.replace('/(tabs)')
				return
			}
			if (!hasLocalOnboarding && !isPreAuthRoute) {
				router.replace('/')
				return
			}
			return
		}

		if (!hasLocalOnboarding && !isPreAuthRoute) {
			router.replace('/')
		}
	}, [hasLocalOnboarding, localOnboardingLoaded, pathname])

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

import { TutorialOverlay } from '@/components/tutorial-overlay'
import { ErrorBoundary } from '@/components/error-boundary'
import { useAppContext } from '../context/AppContext'

function RootLayoutContent() {
	const colorScheme = useColorScheme()
	const { tutorialOverlayVisible, dismissTutorial, themeMode } = useAppContext()

	const activeTheme =
		themeMode === 'dark'
			? customDarkTheme
			: themeMode === 'light'
				? customDefaultTheme
				: colorScheme === 'dark'
					? customDarkTheme
					: customDefaultTheme

	return (
		<ThemeProvider value={activeTheme}>
			<InitialRedirect />
			<NotificationBridge />
			<Stack>
				<Stack.Screen name="index" options={{ headerShown: false }} />
				<Stack.Screen name="contract" options={{ headerShown: false }} />
				<Stack.Screen name="pillars" options={{ headerShown: false }} />
				<Stack.Screen name="manifestation" options={{ headerShown: false }} />
				<Stack.Screen name="carousel" options={{ headerShown: false }} />
				<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
				<Stack.Screen name="modal" options={{ presentation: 'modal', headerShown: false }} />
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
				<Stack.Screen name="referral" options={{ headerShown: false }} />
				<Stack.Screen name="help-center" options={{ headerShown: false }} />

				{/* System Reliability & Release */}
				<Stack.Screen name="keep-alive" options={{ headerShown: false }} />
				<Stack.Screen name="whats-new" options={{ headerShown: false }} />
			</Stack>
			<TutorialOverlay visible={tutorialOverlayVisible} onClose={dismissTutorial} />
			<StatusBar style="dark" />
		</ThemeProvider>
	)
}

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
