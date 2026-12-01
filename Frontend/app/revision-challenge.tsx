import { useRef, useState, type ComponentProps } from 'react'
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { usePathname } from 'expo-router'

import { HeaderNavButton } from '@/components/header-nav-button'
import { StudyAvatar, studyAvatarFor, studyAvatarVoice } from '@/components/study-avatar'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { cellStructureChallenge as challenge, getRevisionChallengeLink, revisionChallengePath } from '@/constants/revision-challenge'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'
import { useMarketContext } from '@/context/MarketContext'
import { useFlashcardSpeech } from '@/hooks/use-flashcard-speech'
import { logEvent } from '@/lib/analytics'

type Step = 'lesson' | 'cards' | 'practice' | 'complete'
const steps = [
  { id: 'lesson', label: 'Lesson' },
  { id: 'cards', label: 'Flashcards' },
  { id: 'practice', label: 'Practice question' },
] as const

function Action({ label, icon, onPress, secondary = false, disabled = false }: {
  label: string
  icon?: ComponentProps<typeof Ionicons>['name']
  onPress: () => void
  secondary?: boolean
  disabled?: boolean
}) {
  const color = secondary ? colors.primary : colors.onAction
  return (
    <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
      style={({ pressed }) => [styles.action, secondary && styles.secondary, (pressed || disabled) && styles.dimmed]}>
      {icon && <Ionicons name={icon} size={19} color={color} accessible={false} />}
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  )
}

export default function RevisionChallengeScreen() {
  const [step, setStep] = useState<Step>('lesson')
  const [cardIndex, setCardIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [shareNotice, setShareNotice] = useState('')
  const [copyLink, setCopyLink] = useState<string>()
  const [saveNotice, setSaveNotice] = useState('')
  const attempt = useRef<'ready' | 'started' | 'completed'>('ready')
  const saving = useRef(false)
  const { flashcards, isLibraryLoaded, saveStudyCards } = useMarketContext()
  const active = usePathname() === revisionChallengePath
  const voice = useFlashcardSpeech(active)
  const card = challenge.cards[cardIndex]
  const mascot = studyAvatarFor(card.front, challenge.course, 'gcse')
  const correct = selectedAnswer === challenge.practice.correctIndex
  const cardsToSave = challenge.cards.filter((item) => !flashcards.some((saved) =>
    !saved.example && saved.front === item.front && saved.back === item.back,
  ))
  const title = `${challenge.course} · ${challenge.title}`

  const shareChallenge = async () => {
    setShareNotice('')
    setCopyLink(undefined)
    const currentOrigin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined
    const link = getRevisionChallengeLink(process.env.EXPO_PUBLIC_WEB_URL, currentOrigin)
    if (!link) {
      setShareNotice('A public link will be available once the web challenge is published.')
      return
    }
    const message = `Try this free 5-minute ${title} challenge.`
    try {
      if (Platform.OS !== 'web') {
        await Share.share(Platform.OS === 'ios' ? { message, url: link } : { message: `${message}\n${link}`, title })
      } else if (typeof navigator.share === 'function' && /^https:/.test(link)) {
        await navigator.share({ title, text: message, url: link })
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link)
        setShareNotice('Challenge link copied.')
      } else {
        setCopyLink(link)
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setCopyLink(link)
    }
  }

  const nextCard = () => {
    voice.stop()
    if (cardIndex < challenge.cards.length - 1) {
      setCardIndex(cardIndex + 1)
      setRevealed(false)
    } else {
      setStep('practice')
    }
  }

  const restart = () => {
    voice.stop()
    setCardIndex(0)
    setRevealed(false)
    setSelectedAnswer(null)
    attempt.current = 'ready'
    setStep('lesson')
  }

  const startFlashcards = () => {
    if (attempt.current !== 'ready') return
    attempt.current = 'started'
    setStep('cards')
    void logEvent('revision_challenge_started', { challengeId: challenge.id })
  }

  const complete = () => {
    if (selectedAnswer === null || attempt.current !== 'started') return
    attempt.current = 'completed'
    setStep('complete')
    void logEvent('revision_challenge_completed', { challengeId: challenge.id })
  }

  const saveCards = () => {
    if (saving.current || !isLibraryLoaded || !cardsToSave.length) return
    saving.current = true
    const note = challenge.lesson.map(({ title, detail }) => `${title}: ${detail}`).join('\n')
    const saved = saveStudyCards(title, note, cardsToSave.map((item) => ({
      ...item, subject: 'Biology', kind: 'recall',
    })), 'topic')
    saving.current = saved.length > 0
    setSaveNotice(saved.length ? 'Saved to Study Cards on this device.' : 'The cards could not be saved. Try again.')
  }

  return (
    <SafeAreaView style={styles.screen}>
      <WorkspaceBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <HeaderNavButton icon="arrow-back" fallbackHref="/" />
          <Action label="Share challenge" icon="share-social-outline" secondary onPress={() => { void shareChallenge() }} />
        </View>
        {!!shareNotice && <Text accessibilityLiveRegion="polite" style={styles.body}>{shareNotice}</Text>}
        {!!copyLink && <Text accessibilityLabel="Challenge link" selectable style={styles.link}>{copyLink}</Text>}

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{challenge.course} · About {challenge.durationMinutes} min</Text>
          <Text accessibilityRole="header" style={styles.title}>{challenge.title}</Text>
          <View style={styles.steps}>
            {steps.map(({ id, label }, index) => {
              const current = step === id
              const completed = step === 'complete' || index < steps.findIndex((candidate) => candidate.id === step)
              return (
                <View key={id} style={[styles.step, current && styles.currentStep]}>
                  {completed && <Ionicons name="checkmark" size={14} color={colors.primary} accessible={false} />}
                  <Text style={styles.stepText} accessibilityLabel={`${label}${current ? ', current step' : completed ? ', complete' : ''}`}>{label}</Text>
                </View>
              )
            })}
          </View>
        </View>

        {step === 'lesson' && (
          <View style={styles.panel}>
            <Text accessibilityRole="header" style={styles.heading}>What does each part of the cell do?</Text>
            {challenge.lesson.map(({ title, detail }) => (
              <View key={title} style={styles.note}>
                <Text accessibilityRole="header" style={styles.noteTitle}>{title}</Text>
                <Text style={styles.body}>{detail}</Text>
              </View>
            ))}
            <Action label="Start flashcards" icon="layers-outline" onPress={startFlashcards} />
            <Pressable accessibilityRole="link" style={styles.sourceLink}
              onPress={() => { void Linking.openURL(challenge.specification).catch(() => setShareNotice('Couldn’t open the AQA specification.')) }}>
              <Text style={styles.link}>AQA specification · Cell structure</Text>
            </Pressable>
          </View>
        )}

        {step === 'cards' && (
          <View style={styles.panel}>
            <Text style={styles.eyebrow}>Flashcard {cardIndex + 1} of {challenge.cards.length}</Text>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.heading}>{card.front}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={voice.speaking ? 'Stop reading question' : 'Read question aloud'}
              onPress={() => { void voice.speak(card.front, studyAvatarVoice[mascot]) }} style={styles.reader}>
              <StudyAvatar name={mascot} moving={voice.speaking} speaking={voice.speaking} />
              <Ionicons name={voice.speaking ? 'stop-circle-outline' : 'volume-medium-outline'} size={20} color={colors.primary} accessible={false} />
              <Text style={styles.link}>{voice.speaking ? 'Stop reading' : 'Read question aloud'}</Text>
            </Pressable>
            {!!voice.error && <Text accessibilityLiveRegion="polite" style={styles.body}>{voice.error}</Text>}
            {revealed ? (
              <>
                <Text accessibilityLiveRegion="polite" style={styles.answer}>{card.back}</Text>
                <Action label={cardIndex < challenge.cards.length - 1 ? 'Next flashcard' : 'Try the practice question'}
                  icon="arrow-forward" onPress={nextCard} />
              </>
            ) : (
              <Action label="Reveal answer" icon="eye-outline" onPress={() => setRevealed(true)} />
            )}
          </View>
        )}

        {step === 'practice' && (
          <View style={styles.panel}>
            <Text accessibilityRole="header" style={styles.heading}>{challenge.practice.question}</Text>
            {challenge.practice.options.map((option, index) => (
              <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: selectedAnswer === index }}
                style={[styles.choice, selectedAnswer === index && styles.selected]} onPress={() => setSelectedAnswer(index)}>
                <Ionicons name={selectedAnswer === index ? 'radio-button-on' : 'radio-button-off'} size={20} color={colors.primary} accessible={false} />
                <Text style={styles.choiceText}>{option}</Text>
              </Pressable>
            ))}
            <Action label="Check answer" icon="checkmark" disabled={selectedAnswer === null} onPress={complete} />
          </View>
        )}

        {step === 'complete' && (
          <View style={styles.panel}>
            <Text accessibilityRole="header" style={styles.heading}>Challenge complete</Text>
            <Text accessibilityLiveRegion="polite" style={styles.answer}>
              {correct ? 'Correct. Mitochondria is the best answer.' : 'The best answer is mitochondria.'}
            </Text>
            <Text style={styles.body}>{challenge.practice.explanation}</Text>
            {cardsToSave.length > 0 && (
              <Action label="Save cards for review" icon="bookmark-outline" onPress={saveCards} disabled={!isLibraryLoaded} />
            )}
            <Text accessibilityLiveRegion="polite" style={styles.body}>
              {saveNotice || (cardsToSave.length === 0 ? 'These cards are already in Study Cards on this device.' : 'Saved cards will appear in Study Cards when they’re due.')}
            </Text>
            <Action label="Try the challenge again" icon="refresh" secondary onPress={restart} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { ...workspaceContent, gap: 18, paddingBottom: 40 },
  top: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  hero: { gap: 10 },
  eyebrow: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  title: { ...workspaceHeading, fontSize: 42, lineHeight: 48 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 7 },
  currentStep: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  stepText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  panel: { gap: 16, padding: 18, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  heading: { ...workspaceHeading, fontSize: 28, lineHeight: 34 },
  note: { gap: 3 },
  noteTitle: { color: colors.ink, fontSize: 16, lineHeight: 23, fontWeight: '800' },
  body: { color: colors.inkSoft, fontSize: 15, lineHeight: 23 },
  answer: { color: colors.ink, fontSize: 18, lineHeight: 25, fontWeight: '700' },
  link: { color: colors.primary, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  sourceLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  reader: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, alignSelf: 'flex-start' },
  action: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.action, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14 },
  secondary: { backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.border },
  actionText: { fontSize: 14, fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  dimmed: { opacity: 0.55 },
  choice: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, backgroundColor: colors.canvas, borderColor: colors.border, borderWidth: 1, padding: 11 },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  choiceText: { color: colors.ink, flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '600' },
})
