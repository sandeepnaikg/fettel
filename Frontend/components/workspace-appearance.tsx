import { createContext, useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'

import { lightColors, workspaceColors, workspaceGradients, type SharedColors } from '@/constants/workspace-theme'

export const WorkspaceAppearance = createContext(false)
export function useAppColors(): SharedColors {
	return useContext(WorkspaceAppearance) ? workspaceColors : lightColors
}

export function WorkspaceBackdrop() {
	return (
		<View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
			<Image
				source={require('../assets/images/journey-landscape.jpg')}
				style={StyleSheet.absoluteFill}
				contentFit="cover"
				contentPosition={{ left: '50%', top: '38%' }}
				blurRadius={38}
				accessible={false}
			/>
			<LinearGradient
				colors={workspaceGradients.background}
				locations={[0, 0.38, 1]}
				style={StyleSheet.absoluteFill}
			/>
		</View>
	)
}
