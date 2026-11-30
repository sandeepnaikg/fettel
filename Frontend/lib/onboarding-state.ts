import Constants, { ExecutionEnvironment } from 'expo-constants'
import { Platform } from 'react-native'

import {
	STORAGE_KEY_ONBOARDING,
	getItemAsync,
	setItemAsync,
	deleteItemAsync
} from '@/constants/storage'

// The welcome flow changed after the original boolean completion flag.
const ONBOARDING_VERSION = '2'
const usesSessionOnboarding =
	Platform.OS !== 'web' && (__DEV__ || Constants.executionEnvironment === ExecutionEnvironment.StoreClient)

let onboardingCache: boolean | null = null

export async function getStoredOnboardingComplete() {
	if (usesSessionOnboarding) return onboardingCache === true

	if (onboardingCache !== null) {
		return onboardingCache
	}

	try {
		const stored = await getItemAsync(STORAGE_KEY_ONBOARDING)
		onboardingCache ??= stored === ONBOARDING_VERSION
	} catch {
		onboardingCache ??= false
	}
	return onboardingCache
}

export async function setStoredOnboardingComplete(value: boolean) {
	onboardingCache = value
	if (usesSessionOnboarding) return

	try {
		if (value) {
			await setItemAsync(STORAGE_KEY_ONBOARDING, ONBOARDING_VERSION)
			return
		}

		await deleteItemAsync(STORAGE_KEY_ONBOARDING)
	} catch (error) {
		console.warn('Failed to persist onboarding state:', error)
	}
}

export async function markOnboardingComplete() {
	await setStoredOnboardingComplete(true)
}

