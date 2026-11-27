import React, { useState } from 'react'
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'
import { useAppContext } from '@/context/AppContext'
import { GoogleMark } from '@/components/google-mark'
import { OnboardingBackground } from '@/components/onboarding-background'
import { HeaderNavButton } from '@/components/header-nav-button'
import { markOnboardingComplete } from '@/lib/onboarding-state'
import { AgeGateModal } from '@/components/age-gate-modal'

export default function AuthScreen() {
	const { updateUserProfile } = useAppContext()
	const [mode, setMode] = useState<'signin' | 'signup'>('signin')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [name, setName] = useState('')
	const [showPassword, setShowPassword] = useState(false)
	const [isLoading, setIsLoading] = useState(false)
	const [showAgeGate, setShowAgeGate] = useState(false)
	const [ageVerified, setAgeVerified] = useState(false)
	const [guardianEmail, setGuardianEmail] = useState<string | undefined>()

	const executeRegistration = async (isMinor: boolean, parentEmail?: string) => {
		setIsLoading(true)
		setTimeout(async () => {
			setIsLoading(false)
			updateUserProfile({
				name: name.trim() || 'Sage Scholar',
				email: email.trim(),
				isGuest: false
			})
			await markOnboardingComplete().catch(() => {})
			router.replace('/permissions')
		}, 800)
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

		if (mode === 'signup' && !ageVerified) {
			setShowAgeGate(true)
			return
		}

		if (mode === 'signin') {
			setIsLoading(true)
			setTimeout(async () => {
				setIsLoading(false)
				updateUserProfile({
					name: 'Sage Scholar',
					email: email.trim(),
					isGuest: false
				})
				await markOnboardingComplete().catch(() => {})
				router.replace('/permissions')
			}, 800)
			return
		}

		executeRegistration(!ageVerified, guardianEmail)
	}

	const handleGoogleLogin = () => {
		setIsLoading(true)
		setTimeout(async () => {
			setIsLoading(false)
			updateUserProfile({
				name: 'Google User',
				email: 'student.google@sagemode.app',
				isGuest: false
			})
			await markOnboardingComplete().catch(() => {})
			router.replace('/permissions')
		}, 900)
	}

	const handleContinueGuest = async () => {
		updateUserProfile({
			name: 'Guest Scholar',
			email: 'guest@sagemode.local',
			isGuest: true
		})
		await markOnboardingComplete().catch(() => {})
		router.replace('/permissions')
	}

	return (
		<SafeAreaView style={styles.container}>
			<OnboardingBackground />
			<View style={styles.header}>
				<HeaderNavButton icon="arrow-back" fallbackHref="/" />
				<Text style={styles.headerTitle}>{mode === 'signin' ? 'Sign In' : 'Create Account'}</Text>
				<View style={{ width: 42 }} />
			</View>

			<KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
				<ScrollView
					contentContainerStyle={styles.scrollContent}
					showsVerticalScrollIndicator={false}
					keyboardShouldPersistTaps="handled"
				>
					<View style={styles.logoBadge}>
						<Ionicons name="sparkles" size={32} color={brand.colors.primary} />
					</View>

					<Text style={styles.brandTitle}>Sage Mode</Text>
					<Text style={styles.brandSubtitle}>
						{mode === 'signin'
							? 'Welcome back. Sync your study rhythm and lock in focus.'
							: 'Join thousands of focused scholars reaching their peak potential.'}
					</Text>

					<View style={styles.modeToggle}>
						<Pressable
							style={[styles.toggleBtn, mode === 'signin' && styles.toggleBtnActive]}
							onPress={() => setMode('signin')}
						>
							<Text style={[styles.toggleBtnText, mode === 'signin' && styles.toggleBtnTextActive]}>
								Sign In
							</Text>
						</Pressable>
						<Pressable
							style={[styles.toggleBtn, mode === 'signup' && styles.toggleBtnActive]}
							onPress={() => setMode('signup')}
						>
							<Text style={[styles.toggleBtnText, mode === 'signup' && styles.toggleBtnTextActive]}>
								Sign Up
							</Text>
						</Pressable>
					</View>

					<View style={styles.formCard}>
						{mode === 'signup' && (
							<View style={styles.inputGroup}>
								<Text style={styles.inputLabel}>Full Name</Text>
								<View style={styles.inputWrap}>
									<Ionicons name="person-outline" size={18} color={brand.colors.inkSoft} />
									<TextInput
										style={styles.textInput}
										placeholder="e.g. Alex Rivera"
										placeholderTextColor={brand.colors.inkSoft}
										value={name}
										onChangeText={setName}
										autoCapitalize="words"
										autoComplete="name"
									/>
								</View>
							</View>
						)}

						<View style={styles.inputGroup}>
							<Text style={styles.inputLabel}>Email Address</Text>
							<View style={styles.inputWrap}>
								<Ionicons name="mail-outline" size={18} color={brand.colors.inkSoft} />
								<TextInput
									style={styles.textInput}
									placeholder="you@domain.com"
									placeholderTextColor={brand.colors.inkSoft}
									value={email}
									onChangeText={setEmail}
									autoCapitalize="none"
									keyboardType="email-address"
									autoComplete="email"
								/>
							</View>
						</View>

						<View style={styles.inputGroup}>
							<Text style={styles.inputLabel}>Password</Text>
							<View style={styles.inputWrap}>
								<Ionicons name="lock-closed-outline" size={18} color={brand.colors.inkSoft} />
								<TextInput
									style={styles.textInput}
									placeholder="••••••••••••"
									placeholderTextColor={brand.colors.inkSoft}
									value={password}
									onChangeText={setPassword}
									secureTextEntry={!showPassword}
									autoComplete="password"
								/>
								<Pressable
									onPress={() => setShowPassword((prev) => !prev)}
									hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
								>
									<Ionicons
										name={showPassword ? 'eye-off-outline' : 'eye-outline'}
										size={18}
										color={brand.colors.inkSoft}
									/>
								</Pressable>
							</View>
						</View>

						<Pressable
							style={({ pressed }) => [styles.primaryButton, (pressed || isLoading) && { opacity: 0.8 }]}
							onPress={handleSubmit}
							disabled={isLoading}
						>
							<Text style={styles.primaryButtonText}>
								{isLoading ? 'Processing...' : mode === 'signin' ? 'Sign In with Email' : 'Create Account'}
							</Text>
						</Pressable>
					</View>

					<View style={styles.dividerRow}>
						<View style={styles.dividerLine} />
						<Text style={styles.dividerText}>or continue with</Text>
						<View style={styles.dividerLine} />
					</View>

					<Pressable
						style={({ pressed }) => [styles.googleButton, pressed && { opacity: 0.8 }]}
						onPress={handleGoogleLogin}
						disabled={isLoading}
					>
						<GoogleMark size={20} />
						<Text style={styles.googleButtonText}>Continue with Google</Text>
					</Pressable>

					<Pressable
						style={({ pressed }) => [styles.guestButton, pressed && { opacity: 0.7 }]}
						onPress={handleContinueGuest}
					>
						<Ionicons name="person-circle-outline" size={20} color={brand.colors.inkSoft} />
						<Text style={styles.guestButtonText}>Continue as guest (No account required)</Text>
					</Pressable>
				</ScrollView>
			</KeyboardAvoidingView>

			<AgeGateModal
				visible={showAgeGate}
				onVerified={(isAdult, parentEmail) => {
					setAgeVerified(true)
					setGuardianEmail(parentEmail)
					setShowAgeGate(false)
					executeRegistration(!isAdult, parentEmail)
				}}
			/>
		</SafeAreaView>
	)
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: brand.colors.canvas
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingTop: 8,
		paddingBottom: 12
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '800',
		color: brand.colors.ink
	},
	scrollContent: {
		paddingHorizontal: 24,
		paddingTop: 16,
		paddingBottom: 48,
		alignItems: 'center'
	},
	logoBadge: {
		width: 72,
		height: 72,
		borderRadius: 36,
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12,
		...shadows.soft
	},
	brandTitle: {
		fontSize: 26,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 6
	},
	brandSubtitle: {
		fontSize: 14,
		color: brand.colors.inkSoft,
		textAlign: 'center',
		lineHeight: 20,
		maxWidth: 290,
		marginBottom: 24
	},
	modeToggle: {
		flexDirection: 'row',
		backgroundColor: brand.colors.surfaceSoft,
		padding: 4,
		borderRadius: 999,
		width: '100%',
		marginBottom: 20
	},
	toggleBtn: {
		flex: 1,
		paddingVertical: 10,
		borderRadius: 999,
		alignItems: 'center'
	},
	toggleBtnActive: {
		backgroundColor: brand.colors.surface,
		...shadows.soft
	},
	toggleBtnText: {
		fontSize: 14,
		fontWeight: '700',
		color: brand.colors.inkSoft
	},
	toggleBtnTextActive: {
		color: brand.colors.ink
	},
	formCard: {
		width: '100%',
		backgroundColor: brand.colors.surface,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: brand.colors.border,
		padding: 20,
		...shadows.card
	},
	inputGroup: {
		marginBottom: 16
	},
	inputLabel: {
		fontSize: 12,
		fontWeight: '800',
		color: brand.colors.inkSoft,
		textTransform: 'uppercase',
		letterSpacing: 0.8,
		marginBottom: 8
	},
	inputWrap: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 14,
		paddingHorizontal: 14,
		height: 48
	},
	textInput: {
		flex: 1,
		fontSize: 15,
		color: brand.colors.ink
	},
	primaryButton: {
		backgroundColor: brand.colors.primary,
		borderRadius: 16,
		paddingVertical: 15,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6,
		...shadows.soft
	},
	primaryButtonText: {
		color: brand.colors.ink,
		fontSize: 15,
		fontWeight: '800'
	},
	dividerRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		width: '100%',
		marginVertical: 20
	},
	dividerLine: {
		flex: 1,
		height: 1,
		backgroundColor: brand.colors.border
	},
	dividerText: {
		fontSize: 12,
		fontWeight: '600',
		color: brand.colors.inkSoft
	},
	googleButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 10,
		width: '100%',
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 16,
		paddingVertical: 14,
		marginBottom: 12,
		...shadows.soft
	},
	googleButtonText: {
		color: brand.colors.ink,
		fontSize: 15,
		fontWeight: '700'
	},
	guestButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingVertical: 12
	},
	guestButtonText: {
		color: brand.colors.inkSoft,
		fontSize: 14,
		fontWeight: '700',
		textDecorationLine: 'underline'
	}
})
