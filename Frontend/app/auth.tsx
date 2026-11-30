import React, { useEffect, useState } from 'react'
import {
	View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, type ViewStyle
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams, usePathname } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import Animated, {
	cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue,
	withRepeat, withTiming, type SharedValue
} from 'react-native-reanimated'

import { brand } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { HeaderNavButton } from '@/components/header-nav-button'
import { markOnboardingComplete } from '@/lib/onboarding-state'
import { AgeGateModal } from '@/components/age-gate-modal'
import { authenticateTara, clearTaraSession } from '@/lib/tara-api'

const authModes = [
	{ id: 'signin', label: 'Sign In' },
	{ id: 'signup', label: 'Sign Up' }
] as const

type AuthMode = (typeof authModes)[number]['id']
type AuthField = 'name' | 'email' | 'password'

const formTransition = { duration: 400, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }
const modeTransition = { duration: 280, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }
const cameraTransition = { duration: 20000, easing: Easing.inOut(Easing.sin) }
const landscapePosition = { left: '50%', top: '36%' } as const
const actionColor = '#0f0f0f'
const fieldHintColor = '#d5e5de'

function AuthBackground({ modeProgress }: { modeProgress: SharedValue<number> }) {
	const isAuthRoute = usePathname() === '/auth'
	const reduceMotion = useReducedMotion()
	const cameraPosition = useSharedValue(0)

	useEffect(() => {
		if (!isAuthRoute || reduceMotion) return

		cameraPosition.set(withRepeat(withTiming(1, cameraTransition), -1, true))
		return () => cancelAnimation(cameraPosition)
	}, [cameraPosition, isAuthRoute, reduceMotion])

	const cameraStyle = useAnimatedStyle<ViewStyle>(() => {
		const position = cameraPosition.get()
		return {
			transform: [
				{ translateX: -6 + position * 12 },
				{ translateY: 4 - position * 8 },
				{ scale: 1.055 + position * 0.058 }
			]
		}
	})
	const signUpStyle = useAnimatedStyle(() => ({ opacity: modeProgress.get() }))

	return (
		<View
			style={StyleSheet.absoluteFill}
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Animated.View style={[StyleSheet.absoluteFill, cameraStyle]}>
				<Image
					source={require('../assets/images/sign-in-landscape.jpg')}
					style={StyleSheet.absoluteFill}
					contentFit="cover"
					contentPosition={landscapePosition}
				/>
				<Animated.View style={[StyleSheet.absoluteFill, signUpStyle]}>
					<Image
						source={require('../assets/images/welcome-landscape.jpg')}
						style={StyleSheet.absoluteFill}
						contentFit="cover"
						contentPosition={landscapePosition}
					/>
				</Animated.View>
			</Animated.View>
			<LinearGradient
				colors={['rgba(6,19,25,0.78)', 'rgba(6,19,25,0.56)', 'rgba(6,19,25,0.54)']}
				locations={[0, 0.45, 1]}
				style={StyleSheet.absoluteFill}
			/>
		</View>
	)
}

export default function AuthScreen() {
	const { updateUserProfile } = useAppContext()
	const { returnTo } = useLocalSearchParams<{ returnTo?: string }>()
	const [mode, setMode] = useState<AuthMode>('signin')
	const [focusedField, setFocusedField] = useState<AuthField | null>(null)
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [name, setName] = useState('')
	const [showPassword, setShowPassword] = useState(false)
	const [isLoading, setIsLoading] = useState(false)
	const [authError, setAuthError] = useState('')
	const [showAgeGate, setShowAgeGate] = useState(false)
	const [birthDate, setBirthDate] = useState<string | undefined>()
	const modeProgress = useSharedValue(0)
	const reduceMotion = useReducedMotion()
	const formProgress = useSharedValue(reduceMotion ? 1 : 0)
	const indicatorStyle = useAnimatedStyle<ViewStyle>(() => ({ left: `${modeProgress.get() * 50}%` }))
	const isSignUp = mode === 'signup'

	useEffect(() => {
		formProgress.set(withTiming(1, formTransition))
		return () => cancelAnimation(formProgress)
	}, [formProgress])

	const formMotionStyle = useAnimatedStyle<ViewStyle>(() => {
		const remaining = 1 - formProgress.get()
		return {
			opacity: 1 - remaining * 0.14,
			transform: [{ perspective: 720 }, { translateY: remaining * 14 }, { rotateX: `${remaining * 5}deg` }]
		}
	})

	const switchMode = (nextMode: AuthMode) => {
		setMode(nextMode)
		modeProgress.set(withTiming(nextMode === 'signin' ? 0 : 1, modeTransition))
	}

	const completeAuth = async (authMode: AuthMode, confirmedBirthDate = birthDate) => {
		setIsLoading(true)
		setAuthError('')
		const controller = new AbortController()
		const timeout = setTimeout(() => controller.abort(), 20_000)
		try {
			const session = await authenticateTara(authMode, email.trim(), password, controller.signal, confirmedBirthDate)
			if (!session) {
				setShowAgeGate(true)
				return
			}
			updateUserProfile({
				...(authMode === 'signup' ? { name: name.trim() || 'Sage Scholar' } : {}),
				email: email.trim(),
				isGuest: false
			})
			await markOnboardingComplete().catch(() => {})
			if (returnTo === 'tara') router.replace('/ai-chat')
			else if (returnTo === 'study-cards') router.replace({ pathname: '/flashcards', params: { section: 'create' } })
			else router.replace('/permissions')
		} catch (issue) {
			setAuthError(controller.signal.aborted ? 'The server took too long. Please try again.' : issue instanceof Error ? issue.message : 'Unable to sign in at the moment.')
		} finally {
			clearTimeout(timeout)
			setIsLoading(false)
		}
	}

	const handleSubmit = async () => {
		if (!email.trim() || !password.trim()) {
			Alert.alert('Required fields', 'Please enter your email and password.')
			return
		}
		if (mode === 'signup' && !name.trim()) {
			Alert.alert('Required fields', 'Please enter your full name.')
			return
		}

		if (mode === 'signup' && !birthDate) {
			setShowAgeGate(true)
			return
		}

		await completeAuth(mode)
	}

	const handleContinueGuest = async () => {
		await clearTaraSession()
		updateUserProfile({
			name: 'Guest Scholar',
			email: 'guest@sagemode.local',
			isGuest: true
		})
		await markOnboardingComplete().catch(() => {})
		router.replace('/permissions')
	}

	return (
		<View style={styles.container}>
			<AuthBackground modeProgress={modeProgress} />
			<StatusBar style="light" />

			<SafeAreaView style={styles.fill}>
				<View style={styles.header}>
					<HeaderNavButton icon="arrow-back" fallbackHref="/" />
					<Text style={styles.headerTitle}>{brand.name}</Text>
					<View style={styles.headerSpacer} />
				</View>

				<KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
					<ScrollView
						contentContainerStyle={styles.scrollContent}
						showsVerticalScrollIndicator={false}
						keyboardShouldPersistTaps="handled"
					>
						<View style={styles.hero}>
							<Text accessibilityRole="header" style={styles.title}>
								{isSignUp ? 'Create your account' : 'Welcome back'}
							</Text>
							<Text style={styles.subtitle}>
								{isSignUp ? 'Set up your space for focused study.' : 'Pick up where you left off.'}
							</Text>
						</View>

						<Animated.View style={[styles.form, formMotionStyle]}>
							<View style={styles.modeToggle} accessibilityRole="tablist" accessibilityLabel="Account options">
								<View style={styles.indicatorTrack} pointerEvents="none">
									<Animated.View style={[styles.modeIndicator, indicatorStyle]} />
								</View>
								{authModes.map(({ id, label }) => (
									<Pressable
										key={id}
										accessibilityRole="tab"
										accessibilityState={{ selected: mode === id }}
										aria-selected={mode === id}
										style={styles.toggleButton}
										onPress={() => switchMode(id)}
									>
										<Text style={[styles.toggleText, mode === id && styles.toggleTextActive]}>{label}</Text>
									</Pressable>
								))}
							</View>

							{isSignUp && (
								<View style={styles.inputGroup}>
									<Text style={styles.inputLabel}>Full Name</Text>
									<View style={[styles.inputWrap, focusedField === 'name' && styles.inputFocused]}>
										<Ionicons name="person-outline" size={18} color={fieldHintColor} />
										<TextInput
											style={styles.textInput}
											accessibilityLabel="Full name"
											placeholder="Alex Rivera"
											placeholderTextColor={fieldHintColor}
											value={name}
											onFocus={() => setFocusedField('name')}
											onBlur={() => setFocusedField(null)}
											onChangeText={setName}
											autoCapitalize="words"
											autoComplete="name"
										/>
									</View>
								</View>
							)}

							<View style={styles.inputGroup}>
								<Text style={styles.inputLabel}>Email Address</Text>
								<View style={[styles.inputWrap, focusedField === 'email' && styles.inputFocused]}>
									<Ionicons name="mail-outline" size={18} color={fieldHintColor} />
									<TextInput
										style={styles.textInput}
										accessibilityLabel="Email address"
										placeholder="you@domain.com"
										placeholderTextColor={fieldHintColor}
										value={email}
										onFocus={() => setFocusedField('email')}
										onBlur={() => setFocusedField(null)}
										onChangeText={setEmail}
										autoCapitalize="none"
										autoCorrect={false}
										keyboardType="email-address"
										autoComplete="email"
									/>
								</View>
							</View>

							<View style={styles.inputGroup}>
								<Text style={styles.inputLabel}>Password</Text>
								<View style={[styles.inputWrap, focusedField === 'password' && styles.inputFocused]}>
									<Ionicons name="lock-closed-outline" size={18} color={fieldHintColor} />
									<TextInput
										style={styles.textInput}
										accessibilityLabel="Password"
										placeholder="Enter your password"
										placeholderTextColor={fieldHintColor}
										value={password}
										onFocus={() => setFocusedField('password')}
										onBlur={() => setFocusedField(null)}
										onChangeText={setPassword}
										secureTextEntry={!showPassword}
										autoComplete={isSignUp ? 'new-password' : 'current-password'}
										autoCapitalize="none"
										autoCorrect={false}
									/>
									<Pressable
										accessibilityRole="button"
										accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
										style={styles.passwordToggle}
										onPress={() => setShowPassword((prev) => !prev)}
									>
										<Ionicons
											name={showPassword ? 'eye-off-outline' : 'eye-outline'}
											size={18}
											color={fieldHintColor}
										/>
									</Pressable>
								</View>
							</View>

							{!!authError && <Text accessibilityLiveRegion="polite" style={styles.authError}>{authError}</Text>}
							<Pressable
								accessibilityRole="button"
								accessibilityState={{ busy: isLoading, disabled: isLoading }}
								style={({ pressed }) => [styles.actionButton, styles.primaryButton, (pressed || isLoading) && styles.pressed]}
								onPress={handleSubmit}
								disabled={isLoading}
							>
								<Text style={styles.primaryButtonText}>
									{isLoading ? 'Processing…' : isSignUp ? 'Create Account' : 'Sign In with Email'}
								</Text>
							</Pressable>

							<Pressable
								accessibilityRole="button"
								style={({ pressed }) => [styles.actionButton, styles.guestButton, pressed && styles.pressed]}
								onPress={handleContinueGuest}
							>
								<Text style={styles.guestButtonText}>Continue as guest</Text>
								<Ionicons name="arrow-forward" size={16} color={brand.colors.surface} />
							</Pressable>
						</Animated.View>
					</ScrollView>
				</KeyboardAvoidingView>
			</SafeAreaView>

			<AgeGateModal
				visible={showAgeGate}
				onClose={() => setShowAgeGate(false)}
				onVerified={(date) => {
					setBirthDate(date)
					setShowAgeGate(false)
					void completeAuth(mode, date)
				}}
			/>
		</View>
	)
}

const styles = StyleSheet.create({
	authError: { color: '#ffd3c9', fontSize: 13, lineHeight: 18 },
	container: {
		flex: 1,
		backgroundColor: '#10292d'
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingTop: 8
	},
	headerTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: brand.colors.surface,
		letterSpacing: 0.2
	},
	headerSpacer: {
		width: 42
	},
	fill: {
		flex: 1
	},
	scrollContent: {
		flexGrow: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingHorizontal: 18,
		paddingTop: 16,
		paddingBottom: 32
	},
	hero: {
		alignItems: 'center',
		width: '100%',
		maxWidth: 420,
		marginBottom: 26
	},
	title: {
		color: brand.colors.surface,
		fontSize: 33,
		fontWeight: '800',
		letterSpacing: -0.8,
		textAlign: 'center'
	},
	subtitle: {
		color: '#e0eee7',
		fontSize: 15,
		lineHeight: 21,
		textAlign: 'center',
		marginTop: 5
	},
	form: {
		width: '100%',
		maxWidth: 420
	},
	modeToggle: {
		flexDirection: 'row',
		backgroundColor: 'rgba(6,16,19,0.38)',
		borderColor: 'rgba(255,255,255,0.32)',
		borderWidth: 1,
		borderRadius: 999,
		padding: 4,
		marginBottom: 19
	},
	indicatorTrack: {
		position: 'absolute',
		top: 4,
		right: 4,
		bottom: 4,
		left: 4
	},
	modeIndicator: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		width: '50%',
		backgroundColor: actionColor,
		borderRadius: 999
	},
	toggleButton: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		minHeight: 44,
		paddingVertical: 8,
		paddingHorizontal: 4,
		borderRadius: 999
	},
	toggleText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#e0eee7',
		textAlign: 'center'
	},
	toggleTextActive: {
		color: brand.colors.surface,
		fontWeight: '800'
	},
	inputGroup: {
		marginBottom: 12
	},
	inputLabel: {
		fontSize: 13,
		fontWeight: '700',
		color: brand.colors.surface,
		marginBottom: 6
	},
	inputWrap: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		backgroundColor: 'rgba(7,17,21,0.60)',
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.45)',
		borderRadius: 13,
		paddingLeft: 12
	},
	inputFocused: {
		backgroundColor: 'rgba(7,17,21,0.78)',
		borderColor: '#bce7d8'
	},
	textInput: {
		flex: 1,
		minWidth: 0,
		minHeight: 46,
		paddingRight: 12,
		fontSize: 16,
		color: brand.colors.surface
	},
	passwordToggle: {
		width: 44,
		minHeight: 46,
		alignItems: 'center',
		justifyContent: 'center'
	},
	actionButton: {
		backgroundColor: actionColor,
		borderRadius: 999,
		minHeight: 48,
		paddingVertical: 13,
		paddingHorizontal: 16,
		alignItems: 'center',
		justifyContent: 'center'
	},
	primaryButton: {
		marginTop: 3
	},
	primaryButtonText: {
		color: brand.colors.surface,
		fontSize: 15,
		fontWeight: '800',
		textAlign: 'center'
	},
	pressed: {
		opacity: 0.8
	},
	guestButton: {
		flexDirection: 'row',
		alignSelf: 'center',
		gap: 6,
		marginTop: 10
	},
	guestButtonText: {
		color: brand.colors.surface,
		fontSize: 14,
		fontWeight: '700',
		flexShrink: 1,
		textAlign: 'center'
	}
})
