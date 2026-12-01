import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react'
import { Animated, ImageBackground, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { useReducedMotion } from 'react-native-reanimated'

import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'

const activities = {
	breathing: { title: 'Gentle breathing', seconds: 60, icon: 'leaf-outline', instruction: 'Let your breath settle into a comfortable pace.' },
	stretch: { title: 'Stretch break', seconds: 60, icon: 'body-outline', instruction: 'Relax your shoulders. Move gently or stay seated if you prefer.' },
	quiet: { title: 'Quiet pause', seconds: 60, icon: 'moon-outline', instruction: 'Set your study materials aside and sit comfortably until you’re ready to return.' },
	screen: { title: 'Screen break', seconds: 30, icon: 'eye-outline', instruction: 'Look at something farther away from the screen for a moment. Blink normally and let the timer run.' },
	water: { title: 'Water break', seconds: 60, icon: 'water-outline', instruction: 'Get a glass of water and take a few sips before returning to your work.' },
	walk: { title: 'Short walk', seconds: 120, icon: 'walk-outline', instruction: 'Take an easy walk somewhere you can move comfortably.' },
	box: { title: 'Box breathing', seconds: 240, icon: 'leaf-outline', instruction: 'Follow the four phases at a comfortable pace.' },
} as const satisfies Record<string, { title: string; seconds: number; icon: ComponentProps<typeof Ionicons>['name']; instruction: string }>

const resetActivities = ['breathing', 'stretch', 'quiet', 'screen', 'water', 'walk'] as const
const boxPhases = ['Breathe in', 'Pause', 'Breathe out', 'Pause'] as const
const gentlePhases = ['Breathe in', 'Breathe out'] as const

type Activity = keyof typeof activities
type Session = { activity: Activity; startedAt: number }

function secondsElapsed(session: Session, now: number) {
	return Math.min(activities[session.activity].seconds, Math.max(0, Math.floor((now - session.startedAt) / 1000)))
}

function formatTime(seconds: number) {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function ResetSession({ onBreathingTime, onlyBox = false }: {
	onBreathingTime: (minutes: number) => void
	onlyBox?: boolean
}) {
	const [activity, setActivity] = useState<Activity>(onlyBox ? 'box' : 'breathing')
	const [started, setStarted] = useState<Session | null>(null)
	const [elapsed, setElapsed] = useState(0)
	const [finishedSeconds, setFinishedSeconds] = useState<number | null>(null)
	const [motionOn, setMotionOn] = useState(true)
	const active = useRef<Session | null>(null)
	const systemReduceMotion = useReducedMotion()
	const [scale] = useState(() => new Animated.Value(1))
	const details = activities[activity]
	const breathing = activity === 'breathing' || activity === 'box'
	const phaseSeconds = activity === 'box' ? 4 : 3
	const phases = activity === 'box' ? boxPhases : gentlePhases
	const phaseNumber = Math.floor(elapsed / phaseSeconds)
	const phase = phases[phaseNumber % phases.length]
	const remaining = Math.max(0, details.seconds - elapsed)
	const displayedSeconds = started ? remaining : finishedSeconds ?? details.seconds

	const finishSession = useCallback((session: Session) => {
		if (active.current !== session) return
		active.current = null
		const used = secondsElapsed(session, Date.now())
		setFinishedSeconds(used)
		setStarted(null)
		if (used > 0 && (session.activity === 'breathing' || session.activity === 'box')) onBreathingTime(used / 60)
	}, [onBreathingTime])

	useFocusEffect(useCallback(() => () => {
		active.current = null
		setStarted(null)
		setElapsed(0)
	}, []))

	useEffect(() => {
		if (!started) return
		const tick = () => {
			if (active.current !== started) return
			const passed = secondsElapsed(started, Date.now())
			setElapsed(passed)
			if (passed >= activities[started.activity].seconds) finishSession(started)
		}
		const interval = setInterval(tick, 250)
		return () => clearInterval(interval)
	}, [started, finishSession])

	useEffect(() => {
		if (!started || !breathing || systemReduceMotion || !motionOn) {
			scale.setValue(1)
			return
		}
		if (phase === 'Pause') return
		const motion = Animated.timing(scale, {
			toValue: phase === 'Breathe in' ? 1.14 : 1,
			duration: phaseSeconds * 1000,
			useNativeDriver: true,
		})
		motion.start()
		return () => motion.stop()
	}, [started, breathing, motionOn, phase, phaseNumber, phaseSeconds, scale, systemReduceMotion])

	const toggleSession = () => {
		if (active.current) {
			finishSession(active.current)
			return
		}
		const session = { activity, startedAt: Date.now() }
		active.current = session
		setElapsed(0)
		setFinishedSeconds(null)
		setStarted(session)
	}

	return (
		<View style={styles.card}>
			{!onlyBox && (
				<ImageBackground
					source={require('../assets/images/onboarding-night-landscape.jpg')}
					imageStyle={styles.image}
					style={styles.hero}
				>
					<View style={styles.heroShade}>
						<Text style={styles.heroTitle}>Take a reset</Text>
						<Text style={styles.heroCopy}>A short break between study sessions.</Text>
					</View>
				</ImageBackground>
			)}
			<View style={styles.content}>
				{!onlyBox && (
					<View style={styles.activities}>
						{resetActivities.map((item) => {
							const selected = activity === item
							const option = activities[item]
							const shortBreak = option.seconds < 60
							const duration = shortBreak ? option.seconds : option.seconds / 60
							const unit = shortBreak ? 'second' : 'minute'
							return (
								<Pressable key={item} accessibilityRole="button" accessibilityState={{ selected, disabled: !!started }}
									accessibilityLabel={`${option.title}, ${duration} ${unit}${duration === 1 ? '' : 's'}`}
									disabled={!!started} onPress={() => { setActivity(item); setFinishedSeconds(null) }}
									style={[styles.activity, selected && styles.selected]}>
									<Ionicons name={option.icon} size={18} color={colors.primary} accessible={false} />
									<View style={styles.activityCopy}>
										<Text style={styles.activityLabel}>{option.title}</Text>
										<Text style={styles.activityDuration}>{duration} {shortBreak ? 'sec' : 'min'}</Text>
									</View>
								</Pressable>
							)
						})}
					</View>
				)}
				<Text accessibilityRole="header" style={styles.title}>{details.title}</Text>
				<Text style={styles.instruction}>{details.instruction}</Text>
				<View style={styles.timerContainer}>
					<Animated.View style={[styles.circle, { transform: [{ scale }] }]}>
						<Text style={styles.time} accessibilityLabel={`${displayedSeconds} seconds`}>
							{formatTime(displayedSeconds)}
						</Text>
						{started && breathing && (
							<Text accessibilityLiveRegion="polite" style={styles.phase}>{phase}</Text>
						)}
					</Animated.View>
				</View>
				{breathing && !systemReduceMotion && (
					<View style={styles.motionRow}>
						<Text style={styles.instruction}>Breathing animation</Text>
						<Switch accessibilityLabel="Breathing animation" value={motionOn} onValueChange={setMotionOn}
							trackColor={{ false: colors.surfaceRaised, true: colors.primary }} thumbColor={colors.ink} />
					</View>
				)}
				{finishedSeconds !== null && (
					<Text accessibilityLiveRegion="polite" style={styles.feedback}>
						Break finished
					</Text>
				)}
				<Pressable accessibilityRole="button" onPress={toggleSession}
					style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
					<Ionicons name={started ? 'stop' : 'play'} size={17} color={colors.onAction} accessible={false} />
					<Text style={styles.buttonLabel}>{started ? 'Finish break' : 'Start break'}</Text>
				</Pressable>
			</View>
		</View>
	)
}

const styles = StyleSheet.create({
	card: { backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
	hero: { minHeight: 148, justifyContent: 'flex-end', backgroundColor: colors.canvas },
	image: { opacity: 0.83 },
	heroShade: { padding: 19, paddingTop: 11, backgroundColor: 'rgba(21,15,15,0.66)', gap: 3 },
	heroTitle: { ...workspaceHeading, color: '#fff6eb', fontSize: 31, lineHeight: 36 },
	heroCopy: { color: '#fff6eb', fontSize: 14, lineHeight: 20 },
	content: { gap: 11, padding: 17 },
	activities: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
	activity: {
		flexBasis: '46%', flexGrow: 1, minWidth: 0, minHeight: 55,
		borderRadius: 13, borderWidth: 1, borderColor: colors.border,
		backgroundColor: colors.surface, paddingHorizontal: 10, paddingVertical: 8, gap: 8,
		flexDirection: 'row', alignItems: 'center',
	},
	selected: { borderColor: colors.primary, backgroundColor: colors.surfaceRaised },
	activityCopy: { flex: 1, minWidth: 0, gap: 2 },
	activityLabel: { color: colors.ink, fontSize: 13, fontWeight: '700' },
	activityDuration: { color: colors.inkSoft, fontSize: 12 },
	title: { ...workspaceHeading, fontSize: 23, lineHeight: 29 },
	instruction: { color: colors.inkSoft, fontSize: 14, lineHeight: 20 },
	timerContainer: { minHeight: 159, alignItems: 'center', justifyContent: 'center' },
	circle: {
		width: 125, height: 125, borderRadius: 63, backgroundColor: colors.surfaceSoft,
		borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center',
	},
	time: { color: colors.ink, fontSize: 31, lineHeight: 38, fontWeight: '700', fontVariant: ['tabular-nums'] },
	phase: { color: colors.primary, fontSize: 13, lineHeight: 18, fontWeight: '700' },
	motionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 },
	feedback: { color: colors.primary, fontSize: 14, lineHeight: 20, textAlign: 'center' },
	button: {
		minHeight: 47, backgroundColor: colors.action, borderRadius: 999, flexDirection: 'row',
		justifyContent: 'center', alignItems: 'center', gap: 7, padding: 9,
	},
	buttonLabel: { color: colors.onAction, fontSize: 15, fontWeight: '800' },
	pressed: { opacity: 0.8 },
})
