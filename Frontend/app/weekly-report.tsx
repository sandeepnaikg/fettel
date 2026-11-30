import { useRef, useState, type ComponentRef } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { captureRef, releaseCapture } from 'react-native-view-shot'
import * as Sharing from 'expo-sharing'

import { HeaderNavButton } from '@/components/header-nav-button'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'
import { useMarketContext } from '@/context/MarketContext'
import { focusDebtBalance } from '@/lib/revision-progress'
import { studyDateKey } from '@/lib/study-dates'

function formatTime(minutes: number) {
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`
}

export default function WeeklyReportScreen() {
  const { blockedApps, sessionHistory } = useAppContext()
  const { flashcards } = useMarketContext()
  const [sharing, setSharing] = useState(false)
  const [error, setError] = useState('')
  const receipt = useRef<ComponentRef<typeof View>>(null)
  const [today] = useState(() => new Date())
  const dateAt = (offset: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12)
  const dates = Array.from({ length: 7 }, (_, index) => dateAt(index - 6))
  const recent = new Map(sessionHistory.map((entry) => [entry.date, entry]))
  const week = dates.map((day) => ({ ...recent.get(studyDateKey(day)), day }))
  const start = studyDateKey(dateAt(-6))
  const end = studyDateKey(today)
  const previousStart = studyDateKey(dateAt(-13))
  const focused = week.reduce((total, entry) => total + (entry.minutes ?? 0), 0)
  const repaid = week.reduce((total, entry) => total + (entry.debtRepaid ?? 0), 0)
  const previousMinutes = sessionHistory.filter((entry) => entry.date >= previousStart && entry.date < start).reduce((total, entry) => total + entry.minutes, 0)
  const bestDay = week.reduce((best, entry) => (entry.minutes ?? 0) > (best.minutes ?? 0) ? entry : best, week[0])
  const reviewed = flashcards.filter((card) => {
    const date = card.lastReviewedAt ? studyDateKey(new Date(card.lastReviewedAt)) : ''
    return date >= start && date <= end
  }).length
  const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
  const metrics = [
    { label: 'Time revising', value: formatTime(focused) },
    { label: 'Debt cleared', value: formatTime(repaid) },
    { label: 'Cards reviewed', value: String(reviewed) },
    { label: 'Best day', value: bestDay.minutes ? weekday.format(bestDay.day) : '—' },
  ]

  async function shareReceipt() {
    if (!receipt.current || sharing) return
    setSharing(true)
    setError('')
    let capture: string | undefined
    try {
      if (Platform.OS === 'web') {
        capture = await captureRef(receipt, { format: 'png', result: 'data-uri' })
        const link = document.createElement('a')
        link.href = capture
        link.download = `sage-mode-revision-${end}.png`
        link.click()
      } else {
        if (!await Sharing.isAvailableAsync()) throw new Error('Sharing is unavailable on this device.')
        capture = await captureRef(receipt, { format: 'png', quality: 1, result: 'tmpfile' })
        await Sharing.shareAsync(capture, { mimeType: 'image/png', dialogTitle: 'Share revision receipt' })
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Couldn’t share the revision receipt.')
    } finally {
      if (capture && Platform.OS !== 'web') releaseCapture(capture)
      setSharing(false)
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <WorkspaceBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
          <Text accessibilityRole="header" style={styles.title}>Weekly report</Text>
        </View>
        <View ref={receipt} collapsable={false} style={styles.receipt}>
          <Text style={styles.period}>{dateLabel.format(dates[0])} – {dateLabel.format(today)}</Text>
          <Text accessibilityRole="header" style={styles.receiptTitle}>Revision receipt</Text>
          <View style={styles.grid}>
            {metrics.map(({ label, value }) => (
              <View key={label} style={styles.metric}>
                <Text style={styles.value}>{value}</Text>
                <Text style={styles.label}>{label}</Text>
              </View>
            ))}
          </View>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Your last seven days</Text>
          <View style={styles.chart}>
            {week.map(({ day, minutes }) => (
              <View key={studyDateKey(day)} accessibilityLabel={`${weekday.format(day)}, ${minutes ?? 0} minutes`} style={styles.day}>
                <View style={styles.barFrame}>
                  <View style={[styles.bar, { height: `${Math.max(3, Math.round((minutes ?? 0) / Math.max(1, bestDay.minutes ?? 0) * 100))}%` }]} />
                </View>
                <Text style={styles.label}>{weekday.format(day)}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.label}>
            {focused ? `Previous seven days · ${formatTime(previousMinutes)} of revision` : 'Finish one revision session to see your stats.'}
          </Text>
          <Text style={styles.label}>Current focus debt · {formatTime(focusDebtBalance(blockedApps))}</Text>
        </View>
        {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="Share revision receipt" onPress={() => { void shareReceipt() }}
          disabled={sharing} style={styles.share}>
          <Ionicons name="share-outline" size={20} color={colors.onAction} />
          <Text style={styles.shareLabel}>{sharing ? 'Preparing image…' : 'Share revision receipt'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { ...workspaceContent, gap: 15, paddingBottom: 30 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...workspaceHeading, fontSize: 30, lineHeight: 37 },
  receipt: { backgroundColor: '#41362f', padding: 20, borderRadius: 23, gap: 12, borderColor: colors.border, borderWidth: 1 },
  period: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  receiptTitle: { ...workspaceHeading, fontSize: 33, lineHeight: 39 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flexBasis: '47%', flexGrow: 1, gap: 5, padding: 12, borderRadius: 12, backgroundColor: '#504137' },
  value: { color: colors.ink, fontSize: 23, fontWeight: '700' },
  label: { color: colors.inkSoft, fontSize: 13, lineHeight: 19 },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: 5 },
  chart: { flexDirection: 'row', gap: 8 },
  day: { flex: 1, alignItems: 'center', gap: 5 },
  barFrame: { height: 70, width: '100%', borderRadius: 7, backgroundColor: '#504137', overflow: 'hidden', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 7, backgroundColor: colors.action },
  share: { flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 999, backgroundColor: colors.action },
  shareLabel: { color: colors.onAction, fontSize: 15, fontWeight: '800' },
  error: { color: colors.danger, fontSize: 13, lineHeight: 20 },
})
