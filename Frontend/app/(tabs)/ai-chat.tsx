import { useEffect, useRef, useState, type ComponentRef } from 'react'
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, usePathname } from 'expo-router'

import { TaraVoiceButton } from '@/components/tara-voice-button'
import { AgeGateModal } from '@/components/age-gate-modal'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { workspaceTabBarHeight } from '@/components/workspace-tab-bar'
import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible'
import { useFlashcardSpeech } from '@/hooks/use-flashcard-speech'
import { detectCrisisSignal, sanitizeAIGeneratedText } from '@/lib/ai-guardrails'
import {
  askTara, fetchTaraCapabilities, readTaraSession, startTaraPreviewSession, taraProviders, TaraApiError,
  type TaraAgeBand, type TaraCapabilities, type TaraMessage, type TaraProvider, type TaraSession,
} from '@/lib/tara-api'
import { addTaraExchange, loadTaraHistory, writeTaraHistory, type TaraConversation } from '@/lib/tara-history'

const prompts = [
  { text: 'Help me plan my revision', icon: 'calendar-outline' },
  { text: 'Explain active recall', icon: 'sparkles-outline' },
  { text: 'Quiz me on GCSE cell biology', icon: 'layers-outline' },
] as const
const taraVoice = { pitch: 1, rate: 0.94, voiceIndex: 0 }

export default function TaraScreen() {
  const [session, setSession] = useState<TaraSession | null>(null)
  const [capabilities, setCapabilities] = useState<TaraCapabilities>()
  const [connectionError, setConnectionError] = useState('')
  const [attempt, retry] = useState(0)
  const [conversations, setConversations] = useState<TaraConversation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pending, setPending] = useState<TaraMessage | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [panel, setPanel] = useState<'history' | 'models' | null>(null)
  const [preferred, setPreferred] = useState<TaraProvider>('gemini')
  const [reading, setReading] = useState<number | null>(null)
  const [speakReplies, setSpeakReplies] = useState(false)
  const [ageGate, setAgeGate] = useState<'send' | 'voice' | null>(null)
  const request = useRef<AbortController | null>(null)
  const feed = useRef<ComponentRef<typeof ScrollView>>(null)
  const insets = useSafeAreaInsets()
  const keyboardVisible = useKeyboardVisible()
  const active = usePathname() === '/ai-chat'
  const voice = useFlashcardSpeech(active)
  const onDeviceChat = conversations.find(({ id }) => id === selectedId)
  const messages = [...(onDeviceChat?.messages ?? []), ...(pending ? [pending] : [])]
  const available = capabilities?.providers ?? []
  const provider = available.includes(preferred) ? preferred : available[0]
  const providerLabel = taraProviders.find(({ id }) => id === provider)?.label
  const adultPreview = capabilities?.minimumAge === 18
  const ageRestricted = session?.user.ageBand === '13-15' || (adultPreview && session?.user.ageBand === '16-17')
  const ageMessage = adultPreview ? 'This hosted Tara pilot is available from age 18.' : 'Tara chat is available from age 16.'
  const composerInset = keyboardVisible ? 9 : workspaceTabBarHeight + Math.max(8, insets.bottom) + 9

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10_000)
    let cancelled = false
    void readTaraSession().then(async (current) => {
      const stored = current ? await loadTaraHistory(current.user.id) : []
      if (cancelled) return
      setSession(current)
      setConversations(stored)
    })
    void fetchTaraCapabilities(controller.signal).then((result) => {
      if (cancelled) return
      setCapabilities(result)
      setConnectionError('')
      setError((current) => current === 'Checking Tara…' ? '' : current)
    }).catch((issue) => {
      if (!cancelled) {
        setConnectionError(issue instanceof TaraApiError ? issue.message : 'Tara is unavailable right now. Your draft is still here.')
        setError((current) => current === 'Checking Tara…' ? '' : current)
      }
    }).finally(() => clearTimeout(timeout))
    return () => {
      cancelled = true
      clearTimeout(timeout)
      controller.abort()
    }
  }, [active, attempt])

  useEffect(() => () => {
    const current = request.current
    request.current = null
    current?.abort()
  }, [])

  const newChat = () => {
    voice.stop()
    setSelectedId(null)
    setDraft('')
    setError('')
    setPanel(null)
  }

  const send = async (verifiedAge?: TaraAgeBand) => {
    const text = draft.trim()
    if (!text || request.current) return
    if (ageRestricted) { setError(ageMessage); return }
    const controller = new AbortController()
    request.current = controller
    const timeout = setTimeout(() => controller.abort(), 65_000)
    const question: TaraMessage = { role: 'user', text }
    const dialogue = [...(onDeviceChat?.messages ?? []), question]
    setError('')
    setPending(question)
    try {
      const availableModels = capabilities ?? await fetchTaraCapabilities(controller.signal)
      const selectedProvider = availableModels.providers.includes(preferred) ? preferred : availableModels.providers[0]
      setCapabilities(availableModels)
      setConnectionError('')
      if (!selectedProvider) {
        setError('No AI models are available yet. Your draft is still here.')
        return
      }

      let currentSession = session
      if (!currentSession) {
        if (!availableModels.localPreview) { signIn(); return }
        const previous = await readTaraSession()
        const age = verifiedAge ?? previous?.user.ageBand
        if (!age) { setAgeGate('send'); return }
        currentSession = await startTaraPreviewSession(age, controller.signal, previous)
        setSession(currentSession)
      }
      if (availableModels.minimumAge === 18 && currentSession.user.ageBand !== 'adult') {
        setError('This hosted Tara pilot is available from age 18.')
        return
      }
      if (currentSession.user.ageBand === '13-15') {
        setError('Tara chat is available from age 16.')
        return
      }

      const sendToModel = async () => {
        if (!currentSession) throw new Error('Tara’s session is unavailable.')
        try {
          return await askTara(selectedProvider, dialogue, currentSession, controller.signal)
        } catch (issue) {
          const age = currentSession.user.ageBand
          if (!availableModels.localPreview || !(issue instanceof TaraApiError) || issue.status !== 401 || !age) throw issue
          currentSession = await startTaraPreviewSession(age, controller.signal, currentSession)
          setSession(currentSession)
          return askTara(selectedProvider, dialogue, currentSession, controller.signal)
        }
      }
      const response = detectCrisisSignal(text)
        ? { text: 'Your wellbeing matters more than this session. If you’re in immediate danger, contact local emergency services now. If you can, tell someone you trust how you’re feeling.' }
        : await sendToModel()
      if (controller.signal.aborted || request.current !== controller) return
      const answer: TaraMessage = {
        role: 'assistant', provider: 'provider' in response ? response.provider : undefined, text: sanitizeAIGeneratedText(response.text),
      }
      const conversation = addTaraExchange(onDeviceChat, question, answer)
      const next = [conversation, ...conversations.filter(({ id }) => id !== conversation.id)].slice(0, 40)
      setConversations(next)
      setSelectedId(conversation.id)
      setDraft('')
      setPending(null)
      if (speakReplies) {
        voice.stop()
        setReading(conversation.messages.length - 1)
        void voice.speak(answer.text, taraVoice)
      }
      try {
        await writeTaraHistory(currentSession.user.id, next)
      } catch {
        if (request.current === controller) setError('The reply arrived, but this device couldn’t save the chat.')
      }
    } catch (issue) {
      if (request.current !== controller) return
      setDraft(text)
      if (issue instanceof TaraApiError && (issue.status === 401 || issue.status === 428)) setSession(null)
      setError(controller.signal.aborted ? 'The reply timed out. Send again to retry.' : issue instanceof TaraApiError ? issue.message : 'The connection dropped. Send again to retry.')
    } finally {
      clearTimeout(timeout)
      if (request.current === controller) {
        request.current = null
        setPending(null)
      }
    }
  }

  const signIn = () => router.push({ pathname: '/auth', params: { returnTo: 'tara' } })
  const requestVoiceAccess = () => {
    if (capabilities?.localPreview) setAgeGate('voice')
    else if (capabilities?.transcription && !session) signIn()
    else retry((value) => value + 1)
  }

  const voiceAge = session?.user.ageBand
  const renewVoiceSession = capabilities?.localPreview && voiceAge ? async (signal: AbortSignal) => {
    const renewed = await startTaraPreviewSession(voiceAge, signal, session)
    setSession(renewed)
    return renewed
  } : undefined

  const verifyAge = async (age: TaraAgeBand) => {
    const action = ageGate
    setAgeGate(null)
    if (action === 'send') {
      await send(age)
      return
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10_000)
    try {
      const previous = await readTaraSession()
      const current = await startTaraPreviewSession(age, controller.signal, previous)
      setSession(current)
      if (age === '13-15') setError('Tara dictation is available from age 16.')
    } catch {
      setError('Couldn’t start Tara dictation. Try again.')
    } finally {
      clearTimeout(timeout)
    }
  }

  const connection = connectionError ||
    (capabilities && !available.length ? 'No AI models are connected yet.' : undefined)

  return (
    <View style={styles.root}>
      <WorkspaceBackdrop />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Chat history" style={styles.iconButton} onPress={() => setPanel('history')}>
            <Ionicons name="menu-outline" size={24} color={colors.primary} />
          </Pressable>
          <View style={styles.identity}>
            <View style={styles.wordmark}>
              <Ionicons name="planet-outline" size={21} color={colors.primary} />
              <Text accessibilityRole="header" style={styles.title}>Tara</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Choose AI model" style={styles.model}
              disabled={!!pending} onPress={() => setPanel('models')}>
              <Text style={styles.modelLabel}>{providerLabel ?? 'Models'}</Text>
              <Ionicons name="chevron-down" size={13} color={colors.primary} />
            </Pressable>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="New chat" style={styles.iconButton} disabled={!!pending} onPress={newChat}>
            <Ionicons name="create-outline" size={22} color={colors.primary} />
          </Pressable>
        </View>

        <ScrollView ref={feed} style={styles.root} contentContainerStyle={styles.feed} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => { if (messages.length) feed.current?.scrollToEnd({ animated: false }) }}>
          {!messages.length && (
            <View style={styles.welcome}>
              <View style={styles.mark}><Ionicons name="planet-outline" size={34} color={colors.primary} /></View>
              <Text accessibilityRole="header" style={styles.welcomeTitle}>What shall we study?</Text>
              <Text style={styles.body}>Ask for an explanation, plan your revision or practise a topic.</Text>
              <View style={styles.prompts}>
                {prompts.map(({ text, icon }) => (
                  <Pressable key={text} accessibilityRole="button" style={styles.prompt} onPress={() => setDraft(text)}>
                    <Ionicons name={icon} size={17} color={colors.primary} />
                    <Text style={styles.label}>{text}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          {messages.map((message, index) => (
            <View key={index} style={message.role === 'user' ? styles.question : styles.answer}>
              <Text style={styles.byline}>{message.role === 'user' ? 'You' : `Tara · ${taraProviders.find(({ id }) => id === message.provider)?.label ?? 'Study guide'}`}</Text>
              <Text selectable style={styles.message}>{message.text}</Text>
              {message.role === 'assistant' && (
                <Pressable accessibilityRole="button" accessibilityLabel={voice.speaking && reading === index ? 'Stop reading reply' : 'Read reply aloud'}
                  style={styles.iconButton} onPress={() => {
                    if (voice.speaking && reading === index) { voice.stop(); return }
                    voice.stop()
                    setReading(index)
                    void voice.speak(message.text, taraVoice)
                  }}>
                  <Ionicons name={voice.speaking && reading === index ? 'stop-circle-outline' : 'volume-medium-outline'} size={20} color={colors.primary} />
                </Pressable>
              )}
            </View>
          ))}
          {pending && <ActivityIndicator accessibilityLabel="Tara is preparing a reply" color={colors.primary} style={styles.loading} />}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: composerInset }]}>
          {!!(error || voice.error) && <Text accessibilityLiveRegion="polite" style={styles.error}>{error || voice.error}</Text>}
          {!!connection && (
            <View style={styles.connection}>
              <Text style={styles.connectionText}>{connection}</Text>
              <Pressable accessibilityRole="button" style={styles.connectionButton} onPress={() => retry((value) => value + 1)}>
                <Text style={styles.label}>Retry</Text>
              </Pressable>
            </View>
          )}
          {!session && !!provider && !capabilities?.localPreview && (
            <Pressable accessibilityRole="button" style={styles.signIn} onPress={signIn}>
              <Text style={styles.onAction}>Sign in to use Tara</Text>
            </Pressable>
          )}
          <View style={styles.composer}>
            <TextInput accessibilityLabel="Message Tara" placeholder="Ask Tara" placeholderTextColor={colors.inkSoft}
              value={draft} onChangeText={setDraft} multiline maxLength={2000} editable={!pending} style={styles.input} />
            <View style={styles.controls}>
              {active && <TaraVoiceButton disabled={!!pending || ageRestricted} session={session} online={!!capabilities?.transcription}
                recordingDestination={capabilities?.localPreview ? 'the Mac running the local preview' : capabilities?.providers.includes('gemini') ? 'Google Gemini' : 'OpenAI'}
                onRetry={requestVoiceAccess} renewSession={renewVoiceSession} onDraft={(text) => {
                setDraft((current) => [current.trim(), text.trim()].filter(Boolean).join(' ').slice(0, 2000))
              }} />}
              <Pressable accessibilityRole="button" accessibilityLabel="Speak replies" accessibilityState={{ selected: speakReplies }}
                style={[styles.iconButton, speakReplies && styles.voiceOn]}
                onPress={() => { if (speakReplies) voice.stop(); setSpeakReplies(!speakReplies) }}>
                <Ionicons name={speakReplies ? 'volume-high-outline' : 'volume-mute-outline'} size={20} color={colors.primary} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Send message"
                disabled={!!pending || !draft.trim()} style={[styles.send, (!!pending || !draft.trim()) && styles.disabled]}
                onPress={() => { void send() }}>
                <Ionicons name="arrow-up" size={21} color={colors.onAction} />
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      <AgeGateModal visible={ageGate !== null} onVerified={(_, age) => { void verifyAge(age) }} onClose={() => setAgeGate(null)} />
      <Modal visible={panel !== null} transparent animationType="fade" onRequestClose={() => setPanel(null)}>
        <View style={styles.modal}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close panel" onPress={() => setPanel(null)} style={StyleSheet.absoluteFill} />
          {panel === 'history' && (
            <View style={[styles.history, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 12 }]}>
              <View style={styles.panelHeader}>
                <Text accessibilityRole="header" style={styles.panelTitle}>Your chats</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close history" style={styles.iconButton} onPress={() => setPanel(null)}>
                  <Ionicons name="close" size={22} color={colors.primary} />
                </Pressable>
              </View>
              <Pressable accessibilityRole="button" disabled={!!pending} style={styles.historyNew} onPress={newChat}>
                <Ionicons name="add" size={19} color={colors.onAction} /><Text style={styles.onAction}>New chat</Text>
              </Pressable>
              <ScrollView contentContainerStyle={styles.historyList}>
                {!conversations.length && <Text style={styles.panelBody}>Your conversations will appear here after your first reply.</Text>}
                {conversations.map((chat) => (
                  <Pressable key={chat.id} accessibilityRole="button" accessibilityState={{ selected: chat.id === selectedId }}
                    style={[styles.historyRow, chat.id === selectedId && styles.voiceOn]} disabled={!!pending}
                    onPress={() => { voice.stop(); setSelectedId(chat.id); setDraft(''); setError(''); setPanel(null) }}>
                    <Ionicons name="chatbubble-outline" size={16} color={colors.primary} />
                    <Text numberOfLines={2} style={styles.historyLabel}>{chat.title}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
          {panel === 'models' && (
            <View style={[styles.models, { marginBottom: insets.bottom + 8 }]}>
              <View style={styles.panelHeader}>
                <Text accessibilityRole="header" style={styles.panelTitle}>Choose a model</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close models" style={styles.iconButton} onPress={() => setPanel(null)}>
                  <Ionicons name="close" size={22} color={colors.primary} />
                </Pressable>
              </View>
              {taraProviders.map(({ id, label }) => {
                const enabled = available.includes(id)
                return (
                  <Pressable key={id} accessibilityRole="button" accessibilityState={{ disabled: !enabled, selected: id === provider }}
                    style={[styles.modelRow, !enabled && styles.disabled]} disabled={!enabled}
                    onPress={() => { setPreferred(id); setPanel(null) }}>
                    <Text style={styles.historyLabel}>{label}</Text>
                    {id === provider ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : !enabled && <Text style={styles.byline}>Unavailable</Text>}
                  </Pressable>
                )
              })}
            </View>
          )}
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0 },
  header: { alignSelf: 'center', width: '100%', maxWidth: 760, paddingHorizontal: 17, paddingTop: 8, gap: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  identity: { alignItems: 'center' },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { ...workspaceHeading, fontSize: 30, lineHeight: 35 },
  model: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  modelLabel: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  feed: { alignSelf: 'center', width: '100%', maxWidth: 720, flexGrow: 1, paddingHorizontal: 21, paddingVertical: 12, gap: 14 },
  welcome: { marginVertical: 'auto', alignItems: 'center', paddingVertical: 16 },
  mark: { width: 56, height: 56, borderRadius: 20, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  welcomeTitle: { ...workspaceHeading, fontSize: 34, lineHeight: 40, textAlign: 'center' },
  body: { color: colors.inkSoft, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 7 },
  prompts: { width: '100%', maxWidth: 450, marginTop: 19, gap: 7 },
  prompt: { minHeight: 43, alignSelf: 'center', borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  question: { alignSelf: 'flex-end', maxWidth: '91%', padding: 12, paddingHorizontal: 14, borderRadius: 17, backgroundColor: colors.surfaceSoft },
  answer: { alignSelf: 'flex-start', maxWidth: '100%', paddingVertical: 5 },
  byline: { color: colors.primary, fontSize: 12, fontWeight: '700', marginBottom: 5 },
  message: { color: colors.ink, fontSize: 15, lineHeight: 23 },
  loading: { alignSelf: 'flex-start', padding: 8 },
  footer: { alignSelf: 'center', width: '100%', maxWidth: 720, paddingHorizontal: 16, paddingTop: 7, gap: 6 },
  composer: { minHeight: 94, padding: 7, borderRadius: 23, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.tabBar },
  input: { color: colors.ink, fontSize: 15, lineHeight: 20, paddingHorizontal: 11, paddingVertical: 10, minHeight: 44, maxHeight: 110 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  voiceOn: { backgroundColor: colors.surfaceSoft },
  send: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.action },
  disabled: { opacity: 0.48 },
  connection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 6 },
  connectionText: { flex: 1, fontSize: 12, lineHeight: 17, color: colors.inkSoft },
  connectionButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  error: { color: colors.danger, fontSize: 13, paddingHorizontal: 6 },
  signIn: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 16, borderRadius: 23, backgroundColor: colors.action, justifyContent: 'center' },
  onAction: { color: colors.onAction, fontSize: 13, fontWeight: '700' },
  modal: { flex: 1, backgroundColor: 'rgba(20,14,11,0.6)' },
  history: { width: '82%', maxWidth: 350, flex: 1, gap: 12, backgroundColor: colors.canvas, borderRightWidth: 1, borderColor: colors.border, paddingHorizontal: 15 },
  panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  panelTitle: { ...workspaceHeading, fontSize: 25, lineHeight: 32 },
  panelBody: { color: colors.inkSoft, fontSize: 13, lineHeight: 19, margin: 6 },
  historyNew: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 45, paddingHorizontal: 12, borderRadius: 24, backgroundColor: colors.action },
  historyList: { gap: 7 },
  historyRow: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 7 },
  historyLabel: { color: colors.ink, fontSize: 14, lineHeight: 20, flex: 1 },
  models: { marginTop: 'auto', alignSelf: 'center', width: '94%', maxWidth: 440, backgroundColor: colors.canvas, padding: 16, gap: 7, borderRadius: 23, borderWidth: 1, borderColor: colors.border },
  modelRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 12, backgroundColor: colors.surfaceSoft },
})
