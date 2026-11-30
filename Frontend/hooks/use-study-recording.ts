import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio'

import type { StudyAttachment } from '@/lib/study-attachment'

const maxRecordingSeconds = 180
const recordingPreset = Platform.OS === 'web' && typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/mp4')
  ? { ...RecordingPresets.HIGH_QUALITY, web: { ...RecordingPresets.HIGH_QUALITY.web, mimeType: 'audio/mp4' } }
  : RecordingPresets.HIGH_QUALITY

export function useStudyRecording(onRecorded: (recording: StudyAttachment) => void) {
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const mounted = useRef(true)
  const inFlight = useRef(false)
  const active = useRef(false)
  const recorder = useAudioRecorder(recordingPreset)
  const deadline = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastUri = useRef<string | undefined>(undefined)

  const release = useCallback(() => {
    void setAudioModeAsync({ allowsRecording: false }).catch(() => {})
  }, [])

  const stop = useCallback(async () => {
    if (!active.current || inFlight.current) return
    clearTimeout(deadline.current)
    active.current = false
    inFlight.current = true
    setBusy(true)
    try {
      await recorder.stop()
      if (!mounted.current) {
        if (Platform.OS === 'web' && recorder.uri) URL.revokeObjectURL(recorder.uri)
        return
      }
      if (!recorder.uri) throw new Error('No recording was captured. Try recording again.')
      if (Platform.OS === 'web' && lastUri.current) URL.revokeObjectURL(lastUri.current)
      lastUri.current = recorder.uri
      onRecorded({
        uri: recorder.uri,
        mimeType: Platform.OS === 'web' ? undefined : 'audio/m4a',
        name: Platform.OS === 'web' ? 'Voice recording' : 'Voice recording.m4a',
      })
    } catch (issue) {
      if (mounted.current) setError(issue instanceof Error ? issue.message : 'The recording could not be saved.')
    } finally {
      release()
      inFlight.current = false
      if (mounted.current) {
        setRecording(false)
        setBusy(false)
      }
    }
  }, [onRecorded, recorder, release])

  const start = async () => {
    if (active.current || inFlight.current) return
    inFlight.current = true
    setError('')
    setBusy(true)
    try {
      const permission = await requestRecordingPermissionsAsync()
      if (!permission.granted) throw new Error('Allow microphone access in your device or browser settings to record.')
      if (!mounted.current) return
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      if (!mounted.current) {
        release()
        return
      }
      await recorder.prepareToRecordAsync()
      if (!mounted.current) {
        await recorder.stop().catch(() => {})
        if (Platform.OS === 'web' && recorder.uri) URL.revokeObjectURL(recorder.uri)
        release()
        return
      }
      recorder.record()
      active.current = true
      setRecording(true)
      deadline.current = setTimeout(() => { void stop() }, maxRecordingSeconds * 1000)
    } catch (issue) {
      release()
      if (mounted.current) setError(issue instanceof Error ? issue.message : 'The microphone could not start.')
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(deadline.current)
      if (active.current) {
        active.current = false
        void recorder.stop().then(() => {
          if (Platform.OS === 'web' && recorder.uri) URL.revokeObjectURL(recorder.uri)
        }).catch(() => {}).finally(release)
      }
      if (Platform.OS === 'web' && lastUri.current) URL.revokeObjectURL(lastUri.current)
    }
  }, [recorder, release])

  return { recording, busy, error, start, stop }
}
