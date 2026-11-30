import { Platform, type TextStyle, type ViewStyle } from 'react-native'
import { brand } from '@/constants/brand'

export const workspaceColors = {
	canvas: '#2b231f',
	surface: 'rgba(65,54,47,0.86)',
	surfaceSoft: 'rgba(89,74,62,0.76)',
	surfaceRaised: '#645246',
	border: 'rgba(242,219,196,0.23)',
	ink: '#fff7ee',
	inkSoft: '#e2d2c5',
	primary: '#f0cfad',
	primarySoft: '#584336',
	onPrimary: '#2c211a',
	action: '#e8cdb3',
	onAction: '#2c211a',
	danger: '#ffc2b5',
	dangerSurface: '#59372e',
	tabBar: 'rgba(61,51,44,0.96)',
	shadow: '#17110e'
}

export const lightColors = {
	...brand.colors,
	onPrimary: brand.colors.ink
}

export type SharedColors = Pick<typeof lightColors, 'canvas' | 'surface' | 'surfaceSoft' | 'border' | 'ink' | 'inkSoft' | 'primary' | 'primarySoft' | 'onPrimary'>

export const workspaceGradients = {
	background: ['rgba(67,48,38,0.65)', 'rgba(60,47,39,0.70)', 'rgba(43,35,31,0.95)'],
	card: ['rgba(118,98,82,0.63)', 'rgba(59,48,42,0.87)'],
	accent: ['rgba(128,105,87,0.76)', 'rgba(78,64,54,0.82)', workspaceColors.surface],
	button: ['#f3dfc9', workspaceColors.action]
} as const

export const workspaceHeading = {
	color: workspaceColors.ink,
	fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }),
	fontSize: 38,
	fontWeight: '400',
	letterSpacing: -0.7,
	lineHeight: 45
} satisfies TextStyle

export const workspaceContent = {
	width: '100%',
	maxWidth: 720,
	alignSelf: 'center',
	paddingHorizontal: 20,
	paddingTop: 18,
	paddingBottom: 114
} satisfies ViewStyle

const panelShadow = {
	shadowColor: workspaceColors.shadow,
	shadowOffset: { width: 0, height: 5 },
	shadowOpacity: 0.18,
	shadowRadius: 12,
	elevation: 2
}

export const workspaceShadows = { card: panelShadow, soft: panelShadow }
