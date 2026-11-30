import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'

import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'
import { MAX_FOCUS_DEBT } from '@/lib/revision-progress'

export function FocusDebtCard({ minutes, onStart }: { minutes: number; onStart: () => void }) {
  const previous = useRef(minutes)
  const [cleared, setCleared] = useState(false)
  const reducedMotion = useReducedMotion()
  const fill = useSharedValue(minutes / MAX_FOCUS_DEBT)
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }))

  useEffect(() => {
    const amount = minutes / MAX_FOCUS_DEBT
    fill.set(reducedMotion ? amount : withTiming(amount, { duration: 260 }))
    const clearedNow = previous.current > 0 && minutes === 0
    previous.current = minutes
    if (!clearedNow) return
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).then(() => setCleared(true)).catch(() => {})
  }, [fill, minutes, reducedMotion])

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <Ionicons name={minutes ? 'hourglass-outline' : 'checkmark-circle-outline'} size={22} color={colors.primary} />
        <Text accessibilityRole="header" style={styles.heading}>Focus debt</Text>
      </View>
      <Text style={styles.message}>{minutes ? `${minutes} min to clear` : cleared ? 'You cleared your focus debt' : 'You’re up to date'}</Text>
      <View accessibilityRole="progressbar" accessibilityLabel="Focus debt balance" accessibilityValue={{ now: minutes, min: 0, max: MAX_FOCUS_DEBT, text: `${minutes} minutes` }} style={styles.track}>
        <Animated.View style={[styles.bar, fillStyle]} />
      </View>
      <Text style={styles.detail}>{minutes ? 'Each minute of revision clears a minute of focus debt.' : 'A little revision now makes the next session easier.'}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Start revising" style={styles.button} onPress={onStart}>
        <Ionicons name="play" size={16} color={colors.onAction} />
        <Text style={styles.buttonLabel}>Start revising</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 10, borderRadius: 23, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  headingRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  heading: { fontSize: 14, fontWeight: '700', color: colors.primary },
  message: { ...workspaceHeading, fontSize: 29, lineHeight: 35 },
  track: { height: 8, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.surfaceRaised },
  bar: { height: '100%', backgroundColor: colors.action, borderRadius: 999 },
  detail: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  button: { minHeight: 48, marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, backgroundColor: colors.action },
  buttonLabel: { color: colors.onAction, fontWeight: '800', fontSize: 15 },
})
