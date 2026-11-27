import {
	STORAGE_KEY_ONBOARDING,
	getItemAsync,
	setItemAsync,
	deleteItemAsync
} from '@/constants/storage'

let onboardingCache: boolean | null = null

export async function getStoredOnboardingComplete() {
	if (onboardingCache !== null) {
		return onboardingCache
	}

	try {
		const stored = await getItemAsync(STORAGE_KEY_ONBOARDING)
		onboardingCache = stored === 'true'
	} catch {
		onboardingCache = false
	}
	return onboardingCache
}

export async function setStoredOnboardingComplete(value: boolean) {
	onboardingCache = value

	try {
		if (value) {
			await setItemAsync(STORAGE_KEY_ONBOARDING, 'true')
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

