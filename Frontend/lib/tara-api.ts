import Constants from 'expo-constants'
import { NativeModules, Platform } from 'react-native'

import { ENV } from '@/constants/env'
import { deleteItemAsync, getItemAsync, setItemAsync, STORAGE_KEY_TARA_SESSION } from '@/constants/storage'

export const taraProviders = [
  { id: 'openai', label: 'ChatGPT' },
  { id: 'anthropic', label: 'Claude' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'grok', label: 'Grok' },
  { id: 'local', label: 'Apple Intelligence' },
] as const

export type TaraProvider = (typeof taraProviders)[number]['id']
export type TaraMessage = { role: 'user' | 'assistant'; text: string; provider?: TaraProvider }
export type TaraAgeBand = '13-15' | '16-17' | 'adult'
export type TaraSession = { accessToken: string; user: { id: string | number; email: string; ageBand?: TaraAgeBand }; server?: string }
export type TaraCapabilities = {
  providers: TaraProvider[]
  transcription: boolean
  studyPacks: boolean
  studyPackProvider?: 'openai' | 'gemini'
  localPreview?: boolean
  minimumAge?: 18
}

const privateHost = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/i
const installablePreview = process.env.EXPO_PUBLIC_TARA_PREVIEW === '1' && !__DEV__

export function getTaraServer() {
  const explicit = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '')
  const previewHost = explicit?.match(/^https:\/\/([a-z0-9.-]+)(?::\d+)?\/v1$/i)?.[1]
  if (installablePreview && (!previewHost?.includes('.') || privateHost.test(previewHost))) {
    throw new TaraApiError('Tara needs a hosted HTTPS API URL for this preview build.', 503)
  }
  if (explicit) return explicit

  if (__DEV__) {
    const browserHost = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hostname : undefined
    const sources = [browserHost, Constants.expoConfig?.hostUri, NativeModules.SourceCode?.scriptURL]
    const host = sources.map((source) => typeof source === 'string' ? source.replace(/^\w+:\/\//, '').split(/[:/]/, 1)[0] : '')
      .find((candidate) => privateHost.test(candidate))
    if (host) return `http://${host}:5050/v1`
  }
  return ENV.apiBaseUrl
}

export class TaraApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

async function callTara<T>(path: string, options: { body?: unknown; token?: string; signal?: AbortSignal; base?: string } = {}): Promise<T> {
  const base = options.base ?? getTaraServer()
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (options.token) headers.Authorization = `Bearer ${options.token}`
  const reply = await fetch(`${base}${path}`, {
    method: options.body === undefined ? 'GET' : 'POST',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })
  const result = await reply.json().catch(() => null)
  if (!reply.ok || !result) {
    throw new TaraApiError(reply.status === 401 && !!options.token ? 'Your session expired. Sign in again.' : result?.message || 'Tara could not complete this request.', reply.status)
  }
  return result
}

export async function readTaraSession(): Promise<TaraSession | null> {
  const value = await getItemAsync(STORAGE_KEY_TARA_SESSION)
  try {
    const session = JSON.parse(value ?? 'null')
    const current = getTaraServer()
    return session?.accessToken && session?.user?.id != null && (!session.server || session.server === current) ? session : null
  } catch {
    return null
  }
}

export async function authenticateTara(mode: 'signin' | 'signup', email: string, password: string, signal?: AbortSignal, birthDate?: string) {
  const server = getTaraServer()
  const { data } = await callTara<{ data: TaraSession | { needsBirthDate: true } }>(mode === 'signin' ? '/auth/login' : '/auth/register', {
    body: { email, password, birthDate }, signal, base: server,
  })
  if (data && 'needsBirthDate' in data) return null
  if (!data?.accessToken || data.user?.id == null) throw new Error('A session could not be started.')
  const session = { ...data, server }
  await setItemAsync(STORAGE_KEY_TARA_SESSION, JSON.stringify(session))
  return session
}

export const clearTaraSession = () => deleteItemAsync(STORAGE_KEY_TARA_SESSION)

export async function fetchTaraCapabilities(signal: AbortSignal) {
  const capabilities = await callTara<TaraCapabilities>('/tara/providers', { signal })
  if (installablePreview && (capabilities.minimumAge !== 18 || capabilities.localPreview ||
    capabilities.providers?.length !== 1 || capabilities.providers[0] !== 'openai')) {
    throw new TaraApiError('The preview server needs the adult Tara pilot configured.', 503)
  }
  return capabilities
}

export async function startTaraPreviewSession(ageBand: TaraAgeBand, signal: AbortSignal, previous?: TaraSession | null) {
  const server = getTaraServer()
  const { data } = await callTara<{ data: TaraSession }>('/tara/preview-session', {
    body: { ageBand, installationId: previous?.user.id },
    base: server,
    signal,
  })
  if (!data?.accessToken || data.user?.id == null) throw new Error('Couldn’t start your Tara session.')
  const session = { ...data, server }
  await setItemAsync(STORAGE_KEY_TARA_SESSION, JSON.stringify(session))
  return session
}

export async function askTara(provider: TaraProvider, messages: TaraMessage[], session: TaraSession, signal: AbortSignal) {
  return callTara<{ text: string; provider: TaraProvider }>('/tara/chat', {
    body: {
      provider,
      messages: messages.slice(-13).map(({ role, text }) => ({ role, text: text.slice(0, role === 'user' ? 2000 : 6000) })),
    },
    token: session.accessToken,
    signal,
    base: session.server,
  })
}

export async function transcribeTaraAudio(attachment: { data: string; mimeType: string }, session: TaraSession, signal: AbortSignal) {
  const { text } = await callTara<{ text: string }>('/tara/transcribe', {
    body: { data: attachment.data, mimeType: attachment.mimeType },
    token: session.accessToken,
    signal,
    base: session.server,
  })
  return text
}

export const fetchTaraStudyPack = (body: unknown, session: TaraSession, signal: AbortSignal) =>
  callTara<unknown>('/tara/study-pack', { body, token: session.accessToken, signal, base: session.server })

export async function requestTaraGuidance(text: string) {
  const session = await readTaraSession()
  if (!session) throw new Error('Sign in to use Tara online.')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30_000)
  try {
    const capabilities = await fetchTaraCapabilities(controller.signal)
    const available = capabilities.providers
    const provider = available.includes('gemini') ? 'gemini' : available[0]
    if (!provider) throw new Error('Tara has no connected model.')
    const messages: TaraMessage[] = [{ role: 'user', text }]
    try {
      return await askTara(provider, messages, session, controller.signal)
    } catch (issue) {
      const age = session.user.ageBand
      if (!capabilities.localPreview || !(issue instanceof TaraApiError) || issue.status !== 401 || !age || age === '13-15') {
        throw issue
      }
      const renewed = await startTaraPreviewSession(age, controller.signal, session)
      return await askTara(provider, messages, renewed, controller.signal)
    }
  } finally {
    clearTimeout(timer)
  }
}
