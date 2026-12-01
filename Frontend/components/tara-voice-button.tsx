import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { File } from 'expo-file-system'

import { workspaceColors as colors } from '@/constants/workspace-theme'
import { useStudyRecording } from '@/hooks/use-study-recording'
import { TaraApiError, transcribeTaraAudio, type TaraSession } from '@/lib/tara-api'
import { readStudyAttachment, type StudyAttachment } from '@/lib/study-attachment'

interface BrowserRecognition {
  lang: string
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

function discardRecording(file?: StudyAttachment) {
  if (!file) return
  try {
    if (Platform.OS === 'web') URL.revokeObjectURL(file.uri)
    else if (file.uri.startsWith('file://')) new File(file.uri).delete()
  } catch {}
}

function browserRecognition() {
  if (Platform.OS !== 'web') return undefined
  const browser = globalThis as typeof globalThis & {
    SpeechRecognition?: new () => BrowserRecognition
    webkitSpeechRecognition?: new () => BrowserRecognition
  }
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition
}

export function TaraVoiceButton({ onDraft, disabled, session, online, recordingDestination, onRetry, renewSession }: {
  onDraft: (text: string) => void
  disabled: boolean
  session: TaraSession | null
  online: boolean
  recordingDestination?: string
  onRetry: () => void
  renewSession?: (signal: AbortSignal) => Promise<TaraSession>
}) {
  const [error, setError] = useState('')
  const [transcribing, setTranscribing] = useState(false)
  const [dictating, setDictating] = useState(false)
  const [clip, setClip] = useState<StudyAttachment>()
  const [showBrowserNotice, setShowBrowserNotice] = useState(false)
  const recognition = useRef<BrowserRecognition | null>(null)
  const request = useRef<AbortController | null>(null)
  const unsubmittedClip = useRef<StudyAttachment | undefined>(undefined)

  const clearClip = () => {
    discardRecording(unsubmittedClip.current)
    unsubmittedClip.current = undefined
    setClip(undefined)
  }

  const transcribe = async (file: StudyAttachment) => {
    if (!session) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60_000)
    request.current = controller
    setTranscribing(true)
    setError('')
    try {
      const { attachment } = await readStudyAttachment(file, true)
      if (!attachment) throw new Error('No audio was captured.')
      const text = await transcribeTaraAudio(attachment, session, controller.signal).catch(async (issue) => {
        if (!renewSession || !(issue instanceof TaraApiError) || issue.status !== 401) throw issue
        const renewed = await renewSession(controller.signal)
        return transcribeTaraAudio(attachment, renewed, controller.signal)
      })
      if (request.current === controller && !controller.signal.aborted) {
        clearClip()
        onDraft(text)
      }
    } catch (issue) {
      if (request.current === controller) {
        setError(controller.signal.aborted ? 'Transcription timed out. Try a shorter recording.' : issue instanceof Error ? issue.message : 'Couldn’t transcribe the recording.')
      }
    } finally {
      clearTimeout(timeout)
      if (request.current === controller) {
        request.current = null
        setTranscribing(false)
      }
    }
  }
  const microphone = useStudyRecording((file) => {
    discardRecording(unsubmittedClip.current)
    unsubmittedClip.current = file
    setClip(file)
  })

  useEffect(() => () => {
    const activeRequest = request.current
    request.current = null
    activeRequest?.abort()
    const activeRecognition = recognition.current
    recognition.current = null
    activeRecognition?.abort()
    discardRecording(unsubmittedClip.current)
    unsubmittedClip.current = undefined
  }, [])

  const handlePress = () => {
    if (dictating) {
      recognition.current?.stop()
      return
    }
    if (microphone.recording) {
      void microphone.stop()
      return
    }
    setError('')
    if (online) {
      if (session) {
        clearClip()
        void microphone.start()
      }
      else onRetry()
      return
    }
    const Recognition = browserRecognition()
    if (!Recognition) {
      clearClip()
      void microphone.start()
      return
    }
    setShowBrowserNotice(true)
  }

  const startBrowserRecognition = () => {
    setShowBrowserNotice(false)
    const Recognition = browserRecognition()
    if (disabled || !Recognition) return
    const service = new Recognition()
    recognition.current = service
    service.lang = 'en-GB'
    service.onresult = (event) => {
      if (recognition.current !== service) return
      const words = Array.from(event.results, (result) => result[0]?.transcript).filter(Boolean).join(' ').trim()
      if (words) onDraft(words)
    }
    service.onerror = () => {
      if (recognition.current === service) setError('Couldn’t transcribe. Check your microphone permission and try again.')
    }
    service.onend = () => {
      if (recognition.current !== service) return
      recognition.current = null
      setDictating(false)
    }
    try {
      service.start()
      setDictating(true)
    } catch {
      recognition.current = null
      setError('Couldn’t start dictation. Try again.')
    }
  }

  const recording = dictating || microphone.recording
  const status = recording ? 'Listening…' : transcribing ? 'Transcribing…' : error || microphone.error

  return (
    <View style={styles.root}>
      <Pressable accessibilityRole="button" accessibilityLabel={recording ? 'Stop dictation' : 'Dictate a message'}
        disabled={microphone.busy || transcribing || (disabled && !recording)} onPress={handlePress}
        style={[styles.button, recording && styles.active]}>
        {transcribing
          ? <ActivityIndicator size="small" color={colors.primary} />
          : <Ionicons name={recording ? 'stop' : 'mic-outline'} size={21} color={recording ? colors.onAction : colors.primary} />}
      </Pressable>
      {!!status && <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text>}
      {showBrowserNotice && !recording && (
        <View style={styles.notice}>
          <Text style={styles.status}>Your browser’s speech service processes the audio and puts the text in your draft.</Text>
          <Pressable accessibilityRole="button" style={styles.clip} onPress={startBrowserRecognition}>
            <Text style={styles.clipText}>Start browser dictation</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.clip} onPress={() => setShowBrowserNotice(false)}>
            <Text style={styles.clipText}>Cancel</Text>
          </Pressable>
        </View>
      )}
      {clip && !recording && !transcribing && (
        <View style={styles.notice}>
          <Text style={styles.status}>{online && session
            ? `Send this recording to ${recordingDestination ?? 'the transcription service'} to turn it into a draft.`
            : 'Your recording is on this device. Connect to Tara to transcribe it.'}</Text>
          <Pressable accessibilityRole="button" style={styles.clip} disabled={disabled}
            onPress={() => { if (online && session) void transcribe(clip); else onRetry() }}>
            <Text style={styles.clipText}>{online && session ? 'Send for transcription' : 'Retry voice'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.clip} onPress={clearClip}>
            <Text style={styles.clipText}>Discard clip</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  notice: { flexBasis: '100%', paddingHorizontal: 5 },
  button: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: colors.action },
  status: { color: colors.inkSoft, flex: 1, fontSize: 12, lineHeight: 16 },
  clip: { minHeight: 44, justifyContent: 'center', flexShrink: 1 },
  clipText: { color: colors.primary, fontSize: 12, lineHeight: 16, fontWeight: '700' },
})
