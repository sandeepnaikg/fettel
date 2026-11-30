import appConfig from '../app.json'

export interface AppEnvironment {
	isProduction: boolean
	appVersion: string
	buildNumber: string
	apiBaseUrl: string
	supportEmail: string
	privacyPolicyUrl: string
	termsUrl: string
	playStoreUrl: string
	minAgeRequirement: number
	enableSimulatedBlockingOnIos: boolean
}

export const ENV: AppEnvironment = {
	isProduction: !__DEV__,
	appVersion: appConfig.expo.version,
	buildNumber: '11',
	apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.sagemode.app/v1',
	supportEmail: 'support@sagemode.app',
	privacyPolicyUrl: 'https://sagemode.app/privacy',
	termsUrl: 'https://sagemode.app/terms',
	playStoreUrl: 'https://play.google.com/store/apps/details?id=com.sandeep_001.sagemode',
	minAgeRequirement: 18,
	enableSimulatedBlockingOnIos: true
}

