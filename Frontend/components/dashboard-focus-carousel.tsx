import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { usePathname } from 'expo-router'
import { useReducedMotion } from 'react-native-reanimated'

import { workspaceColors as colors, workspaceGradients, workspaceHeading } from '@/constants/workspace-theme'
import type { Task } from '@/context/AppContext'

const focusInterval = 5_000

export function DashboardFocusCarousel({ tasks, onStart }: { tasks: Task[]; onStart: (task?: Task) => void }) {
  const reduceMotion = useReducedMotion()
  const { width } = useWindowDimensions()
  const activeRoute = usePathname() === '/dashboard'
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const [position, setPosition] = useState(0)
  const [measuredWidth, setMeasuredWidth] = useState(0)
  const slideWidth = measuredWidth || Math.min(680, Math.max(220, width - 40)) - 36
  const [playing, setPlaying] = useState(!reduceMotion)
  const count = tasks.length
  const index = Math.min(position, Math.max(0, count - 1))
  const task = tasks[index]

  useEffect(() => {
    if (!activeRoute || !playing || count < 2) return
    const timer = setTimeout(() => {
      const next = (index + 1) % count
      setPosition(next)
      list.current?.scrollTo({ x: slideWidth * next, animated: !reduceMotion && next !== 0 })
    }, focusInterval)
    return () => clearTimeout(timer)
  }, [activeRoute, count, index, playing, reduceMotion, slideWidth])

  const go = (step: -1 | 1) => {
    const next = index + step
    setPlaying(false)
    setPosition(next)
    list.current?.scrollTo({ x: slideWidth * next, animated: !reduceMotion })
  }

  return (
    <View style={styles.card}>
      <LinearGradient colors={workspaceGradients.accent} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={styles.header}>
        <Ionicons name="timer-outline" size={17} color={colors.primary} />
        <Text accessibilityRole="header" style={styles.heading}>Next focus session</Text>
        {count > 1 && (
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Pause focus carousel' : 'Play focus carousel'}
            style={styles.iconButton} onPress={() => setPlaying(!playing)}>
            <Ionicons name={playing ? 'pause' : 'play'} size={15} color={colors.primary} />
          </Pressable>
        )}
      </View>
      {task ? (
        <View onLayout={({ nativeEvent }) => {
          const width = nativeEvent.layout.width
          if (!width || width === slideWidth) return
          setMeasuredWidth(width)
          list.current?.scrollTo({ x: width * index, animated: false })
        }}>
          <ScrollView ref={list} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16}
              onScrollBeginDrag={() => setPlaying(false)}
              onScroll={({ nativeEvent }) => {
                const offset = nativeEvent.contentOffset.x
                const next = Math.max(0, Math.min(count - 1, Math.round(offset / slideWidth)))
                if (Math.abs(offset - next * slideWidth) < 4) setPosition(next)
              }}>
              {tasks.map((item, slide) => (
                <View key={item.id} style={{ width: slideWidth }} aria-hidden={slide !== index}
                  accessibilityElementsHidden={slide !== index} importantForAccessibility={slide === index ? 'auto' : 'no-hide-descendants'}>
                  <Text numberOfLines={3} style={styles.title}>{item.title}</Text>
                  <Text style={styles.detail}>{item.durationMinutes} min planned · {item.priority}</Text>
                </View>
              ))}
          </ScrollView>
        </View>
      ) : (
        <View>
          <Text style={styles.title}>Make time to focus</Text>
          <Text style={styles.detail}>Add a task to plan your first focus block.</Text>
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel={task ? 'Start focus' : 'Add a task'}
        onPressIn={() => setPlaying(false)} onPress={() => onStart(task)}
        style={({ pressed }) => [styles.action, pressed && styles.dimmed]}>
        <Ionicons name={task ? 'play' : 'add'} size={18} color={colors.primary} />
        <Text style={styles.actionText}>{task ? 'Start focus' : 'Add a task'}</Text>
      </Pressable>
      {count > 1 && (
        <View style={styles.pager}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous focus session" style={[styles.iconButton, index === 0 && styles.dimmed]}
            disabled={index === 0} onPress={() => go(-1)}>
            <Ionicons name="chevron-back" size={20} color={colors.primary} />
          </Pressable>
          <Text style={styles.position}>{index + 1} of {count}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next focus session" style={[styles.iconButton, index === count - 1 && styles.dimmed]}
            disabled={index === count - 1} onPress={() => go(1)}>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </Pressable>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { padding: 17, borderRadius: 23, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 30, marginBottom: 6 },
  heading: { color: colors.primary, fontSize: 13, fontWeight: '700', flex: 1 },
  title: { ...workspaceHeading, fontSize: 30, lineHeight: 36 },
  detail: { color: colors.inkSoft, fontSize: 14, lineHeight: 20, marginTop: 5, marginBottom: 15 },
  action: { minHeight: 47, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8 },
  actionText: { color: colors.primary, fontWeight: '800', fontSize: 15 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  position: { color: colors.inkSoft, minWidth: 43, textAlign: 'center', fontSize: 12 },
  dimmed: { opacity: 0.45 },
})
