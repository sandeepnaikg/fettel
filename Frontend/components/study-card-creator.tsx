import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as DocumentPicker from 'expo-document-picker'
import { router, useFocusEffect } from 'expo-router'

import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'
import { useMarketContext } from '@/context/MarketContext'
import { useStudyRecording } from '@/hooks/use-study-recording'
import { generateStudyPack } from '@/lib/ai-study'
import { fetchTaraCapabilities, readTaraSession, type TaraCapabilities, type TaraSession } from '@/lib/tara-api'
import { audioFileTypes, readStudyAttachment, scheduleFileTypes, type StudyAttachment } from '@/lib/study-attachment'
import { aqaBiologyCourse, cardsFromNotes, studyEvidenceLabel, studyTopicsFromText, type StudyCourse, type StudyPack } from '@/lib/study-card-drafts'
import { checkedStudySession, suggestStudySession, type StudySessionDraft } from '@/lib/study-session-draft'

const sources = [
  { id: 'notes', label: 'Notes', icon: 'create-outline' },
  { id: 'schedule', label: 'Schedule', icon: 'calendar-outline' },
  { id: 'recording', label: 'Recording', icon: 'mic-outline' },
] as const
type Mode = (typeof sources)[number]['id']
type Icon = ComponentProps<typeof Ionicons>['name']

const prompts: Record<Mode, { title: string; body: string }> = {
  notes: { title: 'Turn notes into cards', body: 'Paste notes, definitions or questions and answers.' },
  schedule: { title: 'Break down your schedule', body: 'Upload a timetable or paste it here to check the topics and plan a revision session.' },
  recording: { title: 'Record a lesson', body: 'Speak or upload a recording. Generate a transcript, a topic breakdown and cards for review.' },
}

const cardLabels = { recall: 'Recall', concept: 'Explain', application: 'Apply' }

function Action({ label, icon, onPress, disabled, primary }: {
  label: string
  icon?: Icon
  onPress: () => void
  disabled?: boolean
  primary?: boolean
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.action, primary && styles.primary, (disabled || pressed) && styles.dimmed]}>
      {icon && <Ionicons name={icon} size={18} color={primary ? colors.onAction : colors.primary} />}
      <Text style={[styles.actionLabel, primary && styles.onPrimary]}>{label}</Text>
    </Pressable>
  )
}

export function StudyCardCreator({ initialSource, initialDeckId, onSaved }: {
  initialSource?: { topic: string; text: string }
  initialDeckId?: string
  onSaved: (message: string, section: 'review' | 'notes', savedDeckId?: string) => void
}) {
  const { addStudyNote, saveStudyCards, flashcardDecks } = useMarketContext()
  const { addTask } = useAppContext()
  const [mode, setMode] = useState<Mode>('notes')
  const [course, setCourse] = useState<StudyCourse | undefined>()
  const [topic, setTopic] = useState(initialSource?.topic ?? '')
  const [source, setSource] = useState(initialSource?.text ?? '')
  const [capabilities, setCapabilities] = useState<TaraCapabilities>()
  const [session, setSession] = useState<TaraSession | null>(null)
  const [attachment, setAttachment] = useState<StudyAttachment>()
  const [preview, setPreview] = useState<{ pack: StudyPack; text: string }>()
  const [deckId, setDeckId] = useState(initialDeckId)
  const [plan, setPlan] = useState<StudySessionDraft>()
  const [addedToRhythm, setAddedToRhythm] = useState(false)
  const [error, setError] = useState('')
  const [planError, setPlanError] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef<AbortController | null>(null)
  const saved = useRef(false)
  const added = useRef(false)
  const microphone = useStudyRecording((recording) => {
    setAttachment(recording)
    setError('')
    setPreview(undefined)
  })
  const editingDisabled = loading || microphone.recording || microphone.busy
  const hasSource = Boolean(source.trim() || attachment)
  const canSavePreview = !!preview?.pack.cards.length && preview.pack.cards.every((card) => !!card.front.trim() && !!card.back.trim())
  const meetsProviderAge = !capabilities?.minimumAge || session?.user.ageBand === 'adult'
  const canGenerateOnline = Boolean(capabilities?.studyPacks && session && meetsProviderAge)
  const subject = course ? aqaBiologyCourse.label : topic.trim()
  const onlineProvider = capabilities?.studyPackProvider === 'openai' ? 'OpenAI' : capabilities?.studyPackProvider === 'gemini' ? 'Google Gemini' : 'its AI provider'
  const title = topic.trim() || source.trim().replace(/\s+/g, ' ').slice(0, 56) || 'Study notes'

  useEffect(() => () => {
    const active = request.current
    request.current = null
    active?.abort()
  }, [])
  useFocusEffect(useCallback(() => {
    const controller = new AbortController()
    void Promise.all([fetchTaraCapabilities(controller.signal), readTaraSession()]).then(([available, session]) => {
      if (controller.signal.aborted) return
      setCapabilities(available)
      setSession(session)
    }).catch(() => {})
    return () => controller.abort()
  }, []))

  const showPreview = (pack: StudyPack, text: string) => {
    const topics = pack.topics.length ? pack.topics : [topic.trim() || pack.title]
    setPreview({ pack: { ...pack, topics }, text })
    setPlan(suggestStudySession(topics[0]))
    setPlanError('')
    added.current = false
    setAddedToRhythm(false)
  }

  const selectFile = async () => {
    setError('')
    try {
      const selection = await DocumentPicker.getDocumentAsync({
        type: mode === 'recording' ? audioFileTypes : scheduleFileTypes,
        copyToCacheDirectory: true,
      })
      if (selection.canceled) return
      setPreview(undefined)
      setAttachment(selection.assets[0])
    } catch {
      setError('Couldn’t open the file picker. Try again.')
    }
  }

  const generate = async () => {
    if (request.current || !hasSource || editingDisabled) return
    setError('')
    setLoading(true)
    const controller = new AbortController()
    request.current = controller
    const timeout = setTimeout(() => {
      controller.abort()
      if (request.current === controller) setError('The study pack timed out. Try again with a shorter source.')
    }, 125_000)
    try {
      const loaded = attachment ? await readStudyAttachment(attachment, mode === 'recording') : undefined
      if (controller.signal.aborted) return
      const text = [source.trim(), loaded?.text].filter(Boolean).join('\n\n')
      const pack = await generateStudyPack({
        mode, topic: topic.trim(), course, text, attachment: loaded?.attachment,
      }, canGenerateOnline, controller.signal)
      if (controller.signal.aborted) return
      if (!pack.cards.length && !pack.topics.length && !pack.steps.length) throw new Error('Add a little more material to find revision topics.')
      showPreview(pack, text)
    } catch (issue) {
      if (!controller.signal.aborted) setError(issue instanceof Error ? issue.message : 'Couldn’t create the study pack. Try again.')
    } finally {
      clearTimeout(timeout)
      if (request.current === controller) {
        request.current = null
        setLoading(false)
      }
    }
  }

  const addSession = (checked: ReturnType<typeof checkedStudySession>, pack: StudyPack, reviewDeckId?: string) => {
    const topics = [...new Set(pack.topics.map((item) => item.trim()).filter(Boolean))]
    addTask(checked.title, 'Medium Priority', checked.durationMinutes, {
      dueDate: checked.dueDate,
      scheduledTime: checked.scheduledTime,
      subject: subject || topics[0],
      notes: topics.length ? `Topics: ${topics.join(', ')}` : undefined,
      breakdownSteps: pack.steps,
      source: pack.source === 'ai' ? 'ai' : 'manual',
      reviewDeckId,
    })
  }

  const confirmPlan = () => {
    if (!plan) return undefined
    try {
      const checked = checkedStudySession(plan)
      setPlanError('')
      return checked
    } catch (issue) {
      setPlanError(issue instanceof Error ? issue.message : 'Check your session details.')
    }
  }

  const addToRhythm = () => {
    if (!preview || added.current) return
    const checked = confirmPlan()
    if (!checked) return
    added.current = true
    addSession(checked, preview.pack)
    setAddedToRhythm(true)
  }

  const savePreview = (alsoSchedule = false) => {
    if (!preview || !canSavePreview || saved.current) return
    const { pack, text } = preview
    const checked = alsoSchedule ? confirmPlan() : undefined
    if (alsoSchedule && (!checked || added.current)) return
    const note = [pack.transcript || text, pack.summary, pack.steps.join('\n')].filter(Boolean).join('\n\n') || pack.title
    const sourceType = mode === 'schedule' ? 'schedule' : mode === 'recording' ? 'transcript' : attachment?.name.toLowerCase().endsWith('.pdf') ? 'pdf' : undefined
    const cards = saveStudyCards(pack.title, note, pack.cards, sourceType, deckId)
    if (cards.length) {
      saved.current = true
      if (checked) {
        added.current = true
        addSession(checked, pack, cards[0].deckId)
      }
      onSaved(`${cards.length} ${cards.length === 1 ? 'card' : 'cards'} added.${checked ? ' Session added to Rhythm.' : ''}`, 'review', cards[0].deckId)
    }
  }

  const previewBasicCards = () => {
    const cards = cardsFromNotes(source, subject || undefined)
    if (cards.length) {
      setError('')
      showPreview({ title, cards, summary: '', steps: [], topics: studyTopicsFromText(source, topic, false), source: 'local' }, source)
    } else {
      setError('Add a definition or a study note to make a card.')
    }
  }

  return (
    <>
      <View style={styles.panel}>
        <View style={styles.sources}>
          {sources.map(({ id, label, icon }) => (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: id === mode }}
              disabled={editingDisabled} style={[styles.source, id === mode && styles.sourceActive]} onPress={() => {
                if (id === mode) return
                setMode(id)
                setSource('')
                setAttachment(undefined)
                setPreview(undefined)
                setError('')
              }}>
              <Ionicons name={icon} size={18} color={colors.primary} />
              <Text style={styles.actionLabel}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text accessibilityRole="header" style={styles.heading}>{prompts[mode].title}</Text>
        <Text style={styles.body}>{prompts[mode].body}</Text>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: !!course }}
          disabled={editingDisabled} style={[styles.choice, course && styles.sourceActive]} onPress={() => {
            setCourse((current) => current ? undefined : aqaBiologyCourse.id)
            setPreview(undefined)
          }}>
          <Ionicons name={course ? 'checkmark-circle-outline' : 'school-outline'} color={colors.primary} size={18} />
          <Text style={styles.actionLabel}>{aqaBiologyCourse.label}</Text>
        </Pressable>
        <TextInput accessibilityLabel="Topic (optional)" placeholder="Topic (optional)" placeholderTextColor={colors.inkSoft}
          style={styles.input} value={topic} editable={!editingDisabled} maxLength={100}
          onChangeText={(value) => { setTopic(value); setPreview(undefined) }} />
        {mode === 'recording' && (
          <View style={styles.fieldActions}>
            <Action label={microphone.recording ? 'Stop recording' : 'Record voice'} icon={microphone.recording ? 'stop' : 'mic'}
              primary disabled={loading || microphone.busy} onPress={() => { void (microphone.recording ? microphone.stop() : microphone.start()) }} />
            <Text accessibilityLiveRegion="polite" style={styles.body}>{microphone.recording ? 'Recording…' : 'Record up to 3 minutes per clip.'}</Text>
          </View>
        )}
        {!microphone.recording && (
          <View style={styles.fieldActions}>
            <Action label={mode === 'schedule' ? 'Choose a schedule file' : mode === 'notes' ? 'Upload notes or a photo' : 'Choose an audio file'}
              icon={mode === 'recording' ? 'musical-notes-outline' : 'cloud-upload-outline'} disabled={editingDisabled} onPress={() => { void selectFile() }} />
            {attachment && (
              <View style={styles.file}>
                <Text style={styles.body} numberOfLines={2}>{attachment.name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Remove attachment" disabled={editingDisabled}
                  style={styles.remove} onPress={() => { setAttachment(undefined); setPreview(undefined) }}>
                  <Ionicons name="close" size={21} color={colors.ink} />
                </Pressable>
              </View>
            )}
          </View>
        )}
        {mode !== 'recording' && (
          <TextInput accessibilityLabel={mode === 'schedule' ? 'Schedule text' : 'Study notes'}
            placeholder={mode === 'schedule' ? 'Or paste your timetable' : 'e.g. ATP: energy carrier in cells'}
            placeholderTextColor={colors.inkSoft} value={source} editable={!editingDisabled} maxLength={24000}
            style={[styles.input, styles.multiline]} multiline textAlignVertical="top"
            onChangeText={(value) => { setSource(value); setPreview(undefined) }} />
        )}
        {(error || (mode === 'recording' && microphone.error)) && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>{error || microphone.error}</Text>
        )}
        {mode === 'notes' && !preview && (
          <View style={styles.actions}>
            <Action label="Save note" disabled={!source.trim() || editingDisabled} onPress={() => {
              if (addStudyNote(title, source)) onSaved('Note saved.', 'notes')
            }} />
            <Action label="Make cards" primary disabled={!source.trim() || editingDisabled} onPress={previewBasicCards} />
          </View>
        )}
        {canGenerateOnline && !preview && (
          <Text style={styles.body}>
            Generating online sends the selected material to Sage Mode’s server and {onlineProvider} for processing.
            {mode === 'recording' ? ' Your recording stays on this device until you choose Generate study pack.' : ''}
          </Text>
        )}
        {(mode !== 'notes' || canGenerateOnline || attachment) && !preview && (
          <Action label={loading ? 'Building study pack…' : 'Generate study pack'} primary={mode !== 'notes'}
            icon="sparkles-outline" disabled={!hasSource || editingDisabled} onPress={() => { void generate() }} />
        )}
        {loading && <ActivityIndicator color={colors.primary} accessibilityLabel="Generating study pack" />}
        {(mode !== 'notes' || attachment) && capabilities?.studyPacks && !session && (
          <Action label="Sign in for AI study packs" icon="log-in-outline" onPress={() => router.push({ pathname: '/auth', params: { returnTo: 'study-cards' } })} />
        )}
        {!!capabilities?.minimumAge && !!session && !meetsProviderAge && (
          <Text style={styles.body}>Online study packs in this preview are available to adults. You can plan from a pasted timetable or make cards from your notes here.</Text>
        )}
        {(mode !== 'notes' || attachment) && !canGenerateOnline && (
          <Text style={styles.body}>PDFs, photos and audio need an AI connection. You can plan from pasted timetables or text files.</Text>
        )}
      </View>
      {preview && (
        <View style={styles.panel}>
          <Text accessibilityRole="header" style={styles.heading}>{preview.pack.title}</Text>
          {!!preview.pack.summary && <Text style={styles.body}>{preview.pack.summary}</Text>}
          {plan && (
            <View style={styles.fieldActions}>
              <Text accessibilityRole="header" style={styles.label}>Check your revision topics</Text>
              {preview.pack.topics.map((value, index) => (
                <TextInput key={index} accessibilityLabel={`Revision topic ${index + 1}`}
                  value={value} editable={!addedToRhythm} onChangeText={(next) => {
                    if (index === 0 && plan.title === suggestStudySession(value).title) {
                      setPlan({ ...plan, title: suggestStudySession(next).title })
                    }
                    setPreview({ ...preview, pack: { ...preview.pack, topics: preview.pack.topics.map((topicName, i) => index === i ? next : topicName) } })
                  }} style={styles.input} maxLength={100} />
              ))}
              <Text accessibilityRole="header" style={styles.label}>Focus session</Text>
              <TextInput accessibilityLabel="Session name" placeholder="Session name" placeholderTextColor={colors.inkSoft}
                value={plan.title} editable={!addedToRhythm} style={styles.input} maxLength={120}
                onChangeText={(title) => setPlan({ ...plan, title })} />
              {([
                { id: 'date', label: 'Date', placeholder: 'DD/MM/YYYY', length: 10 },
                { id: 'time', label: 'Time', placeholder: 'HH:MM', length: 5 },
                { id: 'minutes', label: 'Minutes', placeholder: '25', length: 3 },
              ] as const).map(({ id, label, placeholder, length }) => (
                <View key={id} style={styles.sessionField}>
                  <Text style={styles.body}>{label}</Text>
                  <TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={colors.inkSoft}
                    value={plan[id]} editable={!addedToRhythm} style={[styles.input, styles.sessionInput]} maxLength={length}
                    inputMode={id === 'minutes' ? 'numeric' : 'text'} onChangeText={(value) => setPlan({ ...plan, [id]: value })} />
                </View>
              ))}
              {!!planError && <Text accessibilityLiveRegion="polite" style={styles.error}>{planError}</Text>}
              {addedToRhythm
                ? <Action label="View session in Rhythm" icon="calendar-outline"
                  onPress={() => router.push({ pathname: '/rhythms', params: { queue: String(Date.now()) } })} />
                : <Action label="Add to Rhythm" icon="calendar-outline" onPress={addToRhythm} />}
            </View>
          )}
          {preview.pack.steps.length > 0 && (
            <View style={styles.fieldActions}>
              <Text accessibilityRole="header" style={styles.label}>Study breakdown</Text>
              {preview.pack.steps.map((step, index) => (
                <Text key={index} style={styles.body}>{index + 1}. {step}</Text>
              ))}
            </View>
          )}
          {!!preview.pack.transcript && (
            <View style={styles.fieldActions}>
              <Text accessibilityRole="header" style={styles.label}>Transcript</Text>
              <Text style={styles.body}>{preview.pack.transcript}</Text>
            </View>
          )}
          {preview.pack.cards.length > 0
            ? <Text accessibilityRole="header" style={styles.label}>Card preview</Text>
            : <Action label="Add notes for these topics" icon="create-outline" onPress={() => {
              setMode('notes')
              setTopic(preview.pack.topics[0] || topic)
              setSource('')
              setAttachment(undefined)
              setPreview(undefined)
            }} />}
          {preview.pack.cards.map((card, index) => (
            <View key={index} style={styles.preview}>
              <Text style={styles.kind}>{cardLabels[card.kind ?? 'recall']}{card.subject ? ` · ${card.subject}` : ''}</Text>
              <TextInput accessibilityLabel={`Question ${index + 1}`} style={styles.input} maxLength={500} multiline
                value={card.front} onChangeText={(front) => setPreview({
                  ...preview, pack: { ...preview.pack, cards: preview.pack.cards.map((item, i) => i === index ? { ...item, front } : item) }
                })} />
              <TextInput accessibilityLabel={`Answer ${index + 1}`} style={styles.input} maxLength={1800} multiline
                value={card.back} onChangeText={(back) => setPreview({
                  ...preview, pack: { ...preview.pack, cards: preview.pack.cards.map((item, i) => i === index ? { ...item, back } : item) }
                })} />
              {card.evidence && (
                <View style={styles.evidence}>
                  <Text style={styles.kind}>{studyEvidenceLabel(card.evidence)}</Text>
                  <Text selectable style={styles.body}>{card.evidence.excerpt}</Text>
                </View>
              )}
            </View>
          ))}
          {preview.pack.cards.length > 0 && (
            <View style={styles.fieldActions}>
              <Text accessibilityRole="header" style={styles.label}>Save to deck</Text>
              <View style={styles.deckChoices}>
                {[{ id: undefined, title: subject ? `${subject} deck` : 'Suggested deck' }, ...flashcardDecks].map((deck) => (
                  <Pressable key={deck.id ?? 'suggested-deck'} accessibilityRole="button" accessibilityState={{ selected: deck.id === deckId }}
                    style={[styles.choice, deck.id === deckId && styles.sourceActive]} onPress={() => setDeckId(deck.id)}>
                    <Text style={styles.actionLabel}>{deck.title}</Text>
                  </Pressable>
                ))}
              </View>
              <Action label={`Save ${preview.pack.cards.length} ${preview.pack.cards.length === 1 ? 'card' : 'cards'}`}
                primary icon="checkmark" disabled={editingDisabled || !canSavePreview} onPress={() => savePreview()} />
              {!addedToRhythm && (
                <Action label="Save cards and add to Rhythm" icon="calendar-outline"
                  disabled={editingDisabled || !canSavePreview} onPress={() => savePreview(true)} />
              )}
            </View>
          )}
        </View>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  panel: { gap: 12, padding: 16, borderRadius: 21, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  heading: { ...workspaceHeading, fontSize: 25, lineHeight: 31 },
  body: { color: colors.inkSoft, fontSize: 13, lineHeight: 19, flexShrink: 1 },
  label: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  kind: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  sources: { flexDirection: 'row', gap: 5 },
  source: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 58, paddingHorizontal: 4, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  sourceActive: { backgroundColor: colors.surfaceSoft },
  choice: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, gap: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 16 },
  deckChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fieldActions: { gap: 8 },
  input: { color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, minHeight: 44 },
  sessionField: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sessionInput: { width: 136 },
  multiline: { minHeight: 112 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flexGrow: 1, minHeight: 46, paddingHorizontal: 10, gap: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.surfaceSoft, borderColor: colors.border, borderWidth: 1 },
  actionLabel: { color: colors.ink, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  primary: { backgroundColor: colors.action },
  onPrimary: { color: colors.onAction },
  dimmed: { opacity: 0.55 },
  file: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  remove: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  preview: { gap: 5, borderRadius: 12, padding: 11, backgroundColor: colors.canvas },
  evidence: { gap: 4, paddingTop: 4 },
})
