import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
	cancelAnimation,
	Easing,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withRepeat,
	withSequence,
	withTiming
} from 'react-native-reanimated'

import { workspaceColors as colors } from '@/constants/workspace-theme'

const avatars = {
	owl: require('../assets/images/flashcard-owl.png'),
	fox: require('../assets/images/flashcard-fox.png'),
	frog: require('../assets/images/flashcard-frog.png'),
	bear: require('../assets/images/flashcard-bear.png'),
	rabbit: require('../assets/images/flashcard-rabbit.png'),
	raccoon: require('../assets/images/flashcard-raccoon.png')
}

type StudyCharacter = keyof typeof avatars

export const studyAvatarVoice = {
	owl: { pitch: 0.87, rate: 0.90, voiceIndex: 0 },
	fox: { pitch: 1.12, rate: 0.96, voiceIndex: 1 },
	frog: { pitch: 1.02, rate: 0.87, voiceIndex: 2 },
	bear: { pitch: 0.77, rate: 0.84, voiceIndex: 3 },
	rabbit: { pitch: 1.24, rate: 1.02, voiceIndex: 4 },
	raccoon: { pitch: 0.97, rate: 1.05, voiceIndex: 5 }
} satisfies Record<StudyCharacter, { pitch: number; rate: number; voiceIndex: number }>

export function studyAvatarFor(front: string, source: string, trackId?: string): StudyCharacter {
	const topic = `${source} ${front}`
	if (/\b(computing|code|coding|algorithm|loops?|programming|javascript|python|api|binary|debugging)\b/i.test(topic)) {
		return 'raccoon'
	}
	if (/\b(history|geography|civics|parliament|politics|primary source|revolution|migration|treaty)\b/i.test(topic)) {
		return 'bear'
	}
	if (/\b(language|literature|grammar|vocabulary|cognates?|english|french|spanish|welsh|metaphor)\b/i.test(topic)) {
		return 'rabbit'
	}
	if (/\b(biology|science|cells?|ecology|chlorophyll|photosynthesis|chemistry|genetics|anatomy|osmosis)\b/i.test(topic)) {
		return 'frog'
	}
	if (/\b(math|maths|mean|algebra|physics|calculus|formula|equation|finance|accounting)\b/i.test(topic)) {
		return 'fox'
	}
	if (trackId === 'btech') return 'raccoon'
	if (trackId === 'upsc') return 'bear'
	if (trackId === 'neet') return 'frog'
	if (trackId === 'jee' || trackId === 'ca') return 'fox'
	return 'owl'
}

export function StudyAvatar({ name, moving, speaking = false, large = false }: {
	name: StudyCharacter
	moving: boolean
	speaking?: boolean
	large?: boolean
}) {
	const offset = useSharedValue(0)
	const reduceMotion = useReducedMotion()

	useEffect(() => {
		if (moving && !reduceMotion) {
			const duration = speaking ? 210 : 1_400
			offset.set(withRepeat(
				withSequence(
					withTiming(speaking ? -5 : -4, { duration, easing: Easing.inOut(Easing.sin) }),
					withTiming(0, { duration, easing: Easing.inOut(Easing.sin) })
				),
				-1
			))
		}
		return () => {
			cancelAnimation(offset)
			offset.set(0)
		}
	}, [moving, speaking, offset, reduceMotion])

	const motion = useAnimatedStyle(() => ({
		transform: [{ translateY: offset.get() }, { scale: speaking ? 1 - offset.get() / 115 : 1 }]
	}))

	return (
		<View style={[styles.avatar, large && styles.large]} pointerEvents="none" aria-hidden>
			<Animated.View style={[styles.fill, motion]}>
				<Image source={avatars[name]} contentFit="contain" style={styles.fill} accessible={false} />
			</Animated.View>
			{speaking && (
				<View style={styles.voiceBadge}>
					<Ionicons name="volume-high" size={13} color={colors.onAction} />
				</View>
			)}
		</View>
	)
}

const styles = StyleSheet.create({
	avatar: { width: 76, height: 82 },
	large: { width: 96, height: 104 },
	fill: { width: '100%', height: '100%' },
	voiceBadge: {
		position: 'absolute',
		bottom: 0,
		right: 0,
		width: 25,
		height: 25,
		borderRadius: 13,
		backgroundColor: colors.action,
		alignItems: 'center',
		justifyContent: 'center'
	}
})
