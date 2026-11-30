import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useVideoPlayer, VideoView } from 'expo-video'
import { SafeAreaView } from 'react-native-safe-area-context'

import { HeaderNavButton } from '@/components/header-nav-button'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { LEARNING_TRACKS } from '@/constants/learning'
import { studyLessons, type StudyLesson } from '@/constants/study-lessons'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'

function LessonVideo({ source, poster, title }: { source: number; poster?: number; title: string }) {
  const [started, setStarted] = useState(false)
  const player = useVideoPlayer(source)

  return (
    <View style={styles.video}>
      <VideoView player={player} nativeControls contentFit="contain" style={StyleSheet.absoluteFill} />
      {!started && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Play ${title}`} style={styles.poster} onPress={() => {
          player.play()
          setStarted(true)
        }}>
          <Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
          <View style={styles.play}><Ionicons name="play" size={23} color={colors.onAction} /></View>
        </Pressable>
      )}
    </View>
  )
}

export default function StudyLibraryScreen() {
  const params = useLocalSearchParams<{ track?: string }>()
  const [track, setTrack] = useState(params.track ?? 'all')
  const [opened, setOpened] = useState<StudyLesson | null>(null)
  const lessons = studyLessons.filter((lesson) => track === 'all' || lesson.tracks.some((id) => id === track))

  return (
    <SafeAreaView style={styles.screen}>
      <WorkspaceBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <HeaderNavButton icon="arrow-back" fallbackHref="/dashboard" />
          <Text accessibilityRole="header" style={styles.title}>Study Library</Text>
        </View>
        <Pressable accessibilityRole="link" style={styles.link} onPress={() => router.push('/notes-library')}>
          <Ionicons name="bookmark-outline" size={18} color={colors.primary} />
          <Text style={styles.linkText}>My saved notes</Text>
        </Pressable>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {[{ id: 'all', label: 'All qualifications' }, ...LEARNING_TRACKS].map(({ id, label }) => (
            <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: id === track }}
              style={[styles.filter, id === track && styles.selected]} onPress={() => {
                setTrack(id)
                setOpened(null)
              }}>
              <Text style={[styles.linkText, id === track && styles.selectedText]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {opened ? (
          <View style={styles.card}>
            <Pressable accessibilityRole="button" style={styles.link} onPress={() => setOpened(null)}>
              <Ionicons name="arrow-back" size={17} color={colors.primary} />
              <Text style={styles.linkText}>Back to lessons</Text>
            </Pressable>
            <Text accessibilityRole="header" style={styles.lessonTitle}>{opened.title}</Text>
            <Text style={styles.body}>{opened.objective}</Text>
            {!!opened.video && <LessonVideo key={opened.id} source={opened.video} poster={opened.poster} title={opened.title} />}
            <Text accessibilityRole="header" style={styles.noteTitle}>Lesson notes</Text>
            {opened.notes.split('\n').map((line) => <Text key={line} style={styles.body}>{line}</Text>)}
            <Pressable accessibilityRole="button" style={styles.action}
              onPress={() => router.push({ pathname: '/flashcards', params: { section: 'create', lesson: opened.id } })}>
              <Ionicons name="layers-outline" size={19} color={colors.onAction} />
              <Text style={styles.selectedText}>Make study cards</Text>
            </Pressable>
          </View>
        ) : lessons.map((lesson) => (
          <Pressable key={lesson.id} accessibilityRole="button" style={styles.card} onPress={() => setOpened(lesson)}>
            {lesson.poster && <Image source={lesson.poster} style={styles.video} contentFit="cover" accessible={false} />}
            <Text style={styles.linkText}>{lesson.subject} · {lesson.video ? 'Video and notes' : 'Revision notes'}</Text>
            <Text style={styles.lessonTitle}>{lesson.title}</Text>
            <Text style={styles.body}>{lesson.objective}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { ...workspaceContent, gap: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { ...workspaceHeading, fontSize: 33, lineHeight: 41 },
  filters: { gap: 8, paddingVertical: 3 },
  filter: { minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 13 },
  selected: { backgroundColor: colors.action },
  selectedText: { color: colors.onAction, fontSize: 13, fontWeight: '700' },
  link: { flexDirection: 'row', gap: 8, alignItems: 'center', alignSelf: 'flex-start', minHeight: 44 },
  linkText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  card: { padding: 15, gap: 8, borderRadius: 22, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  video: { aspectRatio: 16 / 9, width: '100%', backgroundColor: colors.canvas, overflow: 'hidden', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  poster: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  play: { width: 47, height: 47, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.action },
  lessonTitle: { ...workspaceHeading, fontSize: 26, lineHeight: 32 },
  noteTitle: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: 10 },
  body: { color: colors.inkSoft, fontSize: 14, lineHeight: 21 },
  action: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 46, backgroundColor: colors.action, borderRadius: 999, marginTop: 8 },
})
