import AsyncStorage from '@react-native-async-storage/async-storage'
import type { TaraMessage } from './tara-api'

export type TaraConversation = { id: string; title: string; messages: TaraMessage[]; updatedAt: number }

export function addTaraExchange(chat: TaraConversation | undefined, question: TaraMessage, answer: TaraMessage): TaraConversation {
  const now = Date.now()
  return {
    id: chat?.id ?? `${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: chat?.title ?? question.text.replace(/\s+/g, ' ').slice(0, 72),
    messages: [...(chat?.messages ?? []), question, answer].slice(-80),
    updatedAt: now,
  }
}

const keyPrefix = 'tara-conversations-v1:'
const key = (accountId: string | number) => `${keyPrefix}${accountId}`

export async function loadTaraHistory(accountId: string | number): Promise<TaraConversation[]> {
  try {
    const value: unknown = JSON.parse(await AsyncStorage.getItem(key(accountId)) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter(({ id, title, messages } = {}) =>
      typeof id === 'string' && typeof title === 'string' && Array.isArray(messages))
  } catch {
    return []
  }
}

export function writeTaraHistory(accountId: string | number, conversations: TaraConversation[]) {
  return AsyncStorage.setItem(key(accountId), JSON.stringify(conversations))
}

export const deleteTaraHistory = (accountId: string | number) => AsyncStorage.removeItem(key(accountId))

export async function deleteAllLocalTaraHistory() {
  const stored = await AsyncStorage.getAllKeys()
  const histories = stored.filter((item) => item.startsWith(keyPrefix))
  if (histories.length) await AsyncStorage.multiRemove(histories)
}
