import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'

import { HeaderNavButton } from '@/components/header-nav-button'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'
import { useMarketContext } from '@/context/MarketContext'
import { LEARNING_TRACKS } from '@/constants/learning'

export default function PastPaperScreen() {
  const { examTracker, userProfile, nuclearMode, setNuclearMode, recordSession } = useAppContext()
  const { mockTests, addMockTestResult } = useMarketContext()
  const [duration, setDuration] = useState('')
  const [remaining, setRemaining] = useState(0)
  const [stage, setStage] = useState<'setup' | 'timing' | 'mark' | 'saved'>('setup')
  const [mark, setMark] = useState('')
  const [maximum, setMaximum] = useState('')
  const [topics, setTopics] = useState('')
  const [error, setError] = useState('')
  const deadline = useRef<number | undefined>(undefined)
  const previousShield = useRef<boolean | undefined>(undefined)
  const track = LEARNING_TRACKS.find(({ label }) => label === userProfile.examType)?.id
  const lastMock = mockTests.find((result) => !track || result.trackId === track)

  const finish = () => {
    const target = deadline.current
    if (target === undefined) return
    deadline.current = undefined
    const elapsed = Math.max(0, Math.min(Number(duration), Number(duration) - Math.ceil((target - Date.now()) / 60000)))
    if (elapsed) recordSession(elapsed)
    setNuclearMode(previousShield.current ?? false)
    previousShield.current = undefined
    setStage('mark')
  }

  useEffect(() => {
    if (stage !== 'timing') return
    const interval = setInterval(() => {
      const target = deadline.current
      if (target === undefined) return
      const seconds = Math.max(0, Math.ceil((target - Date.now()) / 1000))
      setRemaining(seconds)
      if (!seconds) {
        deadline.current = undefined
        recordSession(Number(duration))
        setNuclearMode(previousShield.current ?? false)
        previousShield.current = undefined
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        setStage('mark')
      }
    }, 250)
    return () => clearInterval(interval)
  }, [stage, duration, recordSession, setNuclearMode])

  useEffect(() => () => {
    if (previousShield.current !== undefined) setNuclearMode(previousShield.current)
  }, [setNuclearMode])

  const start = () => {
    const minutes = Number(duration)
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) {
      setError('Enter the paper duration in minutes, from 1 to 240.')
      return
    }
    previousShield.current = nuclearMode
    setNuclearMode(true)
    setRemaining(minutes * 60)
    deadline.current = Date.now() + minutes * 60_000
    setError('')
    setStage('timing')
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  }

  const saveResult = () => {
    const earned = Number(mark)
    const available = Number(maximum)
    if (!mark.trim() || !Number.isFinite(earned) || !Number.isFinite(available) || earned < 0 || available <= 0 || earned > available) {
      setError('Enter your mark and the total marks available.')
      return
    }
    addMockTestResult(earned / available * 100, topics.split(/[,\n]/).map((topic) => topic.trim()).filter(Boolean), track)
    setError('')
    setStage('saved')
  }

  return (
    <SafeAreaView style={styles.screen}>
      <WorkspaceBackdrop />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <HeaderNavButton icon="arrow-back" fallbackHref="/exam-tracker" />
          <Text accessibilityRole="header" style={styles.title}>Past-paper practice</Text>
        </View>
        <View style={styles.panel}>
          {stage === 'setup' && (
            <>
              <Text style={styles.label}>{[examTracker.examName, examTracker.examBoard].filter(Boolean).join(' · ')}</Text>
              <Text style={styles.body}>Check the time printed on your paper and enter it below.</Text>
              <TextInput accessibilityLabel="Paper duration" keyboardType="number-pad" placeholder="Duration in minutes"
                placeholderTextColor={colors.inkSoft} style={styles.input} value={duration} onChangeText={setDuration} />
              <Pressable accessibilityRole="button" style={styles.action} onPress={start}><Text style={styles.actionText}>Start paper</Text></Pressable>
            </>
          )}
          {stage === 'timing' && (
            <>
              <Text accessibilityLabel="Time remaining" style={styles.timer}>
                {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
              </Text>
              <Pressable accessibilityRole="button" style={styles.action} onPress={finish}><Text style={styles.actionText}>Finish and mark paper</Text></Pressable>
            </>
          )}
          {stage === 'mark' && (
            <>
              <Text accessibilityRole="header" style={styles.label}>Record your result</Text>
              <TextInput accessibilityLabel="Marks earned" keyboardType="decimal-pad" placeholder="Marks earned"
                placeholderTextColor={colors.inkSoft} style={styles.input} value={mark} onChangeText={setMark} />
              <TextInput accessibilityLabel="Marks available" keyboardType="decimal-pad" placeholder="Marks available"
                placeholderTextColor={colors.inkSoft} style={styles.input} value={maximum} onChangeText={setMaximum} />
              <TextInput accessibilityLabel="Topics to revisit" placeholder="Topics to revisit, separated by commas"
                placeholderTextColor={colors.inkSoft} style={styles.input} value={topics} onChangeText={setTopics} multiline />
              <Pressable accessibilityRole="button" style={styles.action} onPress={saveResult}><Text style={styles.actionText}>Save result</Text></Pressable>
            </>
          )}
          {stage === 'saved' && <Text accessibilityLiveRegion="polite" style={styles.label}>Result saved.</Text>}
          {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
        </View>
        {lastMock && (
          <View style={styles.panel}>
            <Text accessibilityRole="header" style={styles.label}>Last practice · {lastMock.scorePercent}%</Text>
            {lastMock.weakTopics.map((topic) => <Text style={styles.body} key={topic}>{topic}</Text>)}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { ...workspaceContent, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...workspaceHeading, fontSize: 29, lineHeight: 36, flexShrink: 1 },
  panel: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 22, padding: 16, gap: 12 },
  label: { fontSize: 17, fontWeight: '700', color: colors.ink },
  body: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  error: { fontSize: 13, color: colors.danger, lineHeight: 19 },
  input: { minHeight: 48, backgroundColor: colors.canvas, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12, fontSize: 15, color: colors.ink },
  action: { minHeight: 48, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.action, borderRadius: 999 },
  actionText: { fontSize: 15, fontWeight: '700', color: colors.onAction },
  timer: { ...workspaceHeading, fontSize: 61, lineHeight: 72, textAlign: 'center', fontVariant: ['tabular-nums'] },
})
