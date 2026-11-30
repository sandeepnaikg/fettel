import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import * as Speech from 'expo-speech'
import { setAudioModeAsync } from 'expo-audio'

export interface StudyVoice {
	pitch: number
	rate: number
	voiceIndex: number
}

export function useFlashcardSpeech(active: boolean) {
	const [speaking, setSpeaking] = useState(false)
	const [error, setError] = useState('')
	const utterance = useRef(0)
	const playing = useRef(false)

	const cancel = useCallback(() => {
		utterance.current += 1
		if (!playing.current) return
		playing.current = false
		void Speech.stop().catch(() => {})
	}, [])

	const stop = useCallback(() => {
		cancel()
		setSpeaking(false)
		setError('')
	}, [cancel])

	useEffect(() => {
		if (active || !playing.current) return
		const id = ++utterance.current
		playing.current = false
		void Speech.stop().catch(() => {}).then(() => {
			if (utterance.current === id) setSpeaking(false)
		})
	}, [active])

	useEffect(() => cancel, [cancel])

	const speak = async (text: string, voice: StudyVoice) => {
		if (!active) return
		if (playing.current) {
			stop()
			return
		}
		if (Platform.OS === 'web' && typeof globalThis.speechSynthesis === 'undefined') {
			setError('This browser has no text-to-speech voice available.')
			return
		}
		const id = ++utterance.current
		playing.current = true
		setError('')
		setSpeaking(true)
		const finish = (failed = false) => {
			if (utterance.current !== id) return
			playing.current = false
			setSpeaking(false)
			if (failed) setError('Couldn’t play the voice. Check your device’s text-to-speech settings and try again.')
		}

		try {
			if (Platform.OS === 'ios') await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})
			const voices = await Speech.getAvailableVoicesAsync().catch(() => [])
			if (utterance.current !== id) return
			const britishVoices = voices.filter(({ language }) => /^en[-_]gb$/i.test(language))
			const englishVoices = voices.filter(({ language }) => /^en\b/i.test(language))
			const preferred = britishVoices.length ? britishVoices : englishVoices
			Speech.speak(text.slice(0, Speech.maxSpeechInputLength), {
				pitch: voice.pitch,
				rate: voice.rate,
				voice: preferred[voice.voiceIndex % preferred.length]?.identifier,
				language: britishVoices.length || !englishVoices.length ? 'en-GB' : undefined,
				useApplicationAudioSession: Platform.OS === 'ios' ? true : undefined,
				onDone: () => finish(),
				onStopped: () => finish(),
				onError: () => finish(true)
			})
		} catch {
			finish(true)
		}
	}

	return { speaking: active && speaking, error, speak, stop }
}
