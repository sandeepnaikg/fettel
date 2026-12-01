import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEY_TASKS = 'app_tasks';
export const STORAGE_KEY_PERSONA = 'app_persona';
export const STORAGE_KEY_SESSIONS = 'app_sessions';
export const STORAGE_KEY_APPS = 'app_blocked_apps';
export const STORAGE_KEY_MARKET_STATE = 'market_state_v1';
export const STORAGE_KEY_ONBOARDING = 'app_onboarding_complete';
export const STORAGE_KEY_USER_PROFILE = 'app_user_profile';
export const STORAGE_KEY_GLOBAL_SHIELD = 'app_global_shield';
export const STORAGE_KEY_THEME_MODE = 'app_theme_mode';
export const STORAGE_KEY_NOTIF_SCHEDULE = 'app_notif_schedule';
export const STORAGE_KEY_PERMISSIONS = 'app_permissions';
export const STORAGE_KEY_TUTORIAL_SEEN = 'app_tutorial_seen';
const STORAGE_KEY_LAST_SYNC = 'app_last_sync';
export const STORAGE_KEY_ACHIEVEMENTS = 'app_achievements';
export const STORAGE_KEY_EXAMS = 'app_exams';
export const STORAGE_KEY_DECKS = 'app_decks';
export const STORAGE_KEY_PARTNERS = 'app_partners';
export const STORAGE_KEY_WELLBEING = 'app_wellbeing';
export const STORAGE_KEY_TARA_SESSION = 'app_tara_session';
export const STORAGE_KEY_ANALYTICS = 'app_analytics_events';

export const ALL_STORAGE_KEYS = [
  STORAGE_KEY_TASKS,
  STORAGE_KEY_PERSONA,
  STORAGE_KEY_SESSIONS,
  STORAGE_KEY_APPS,
  STORAGE_KEY_MARKET_STATE,
  STORAGE_KEY_ONBOARDING,
  STORAGE_KEY_USER_PROFILE,
  STORAGE_KEY_GLOBAL_SHIELD,
  STORAGE_KEY_THEME_MODE,
  STORAGE_KEY_NOTIF_SCHEDULE,
  STORAGE_KEY_PERMISSIONS,
  STORAGE_KEY_TUTORIAL_SEEN,
  STORAGE_KEY_LAST_SYNC,
  STORAGE_KEY_ACHIEVEMENTS,
  STORAGE_KEY_EXAMS,
  STORAGE_KEY_DECKS,
  STORAGE_KEY_PARTNERS,
  STORAGE_KEY_WELLBEING,
  STORAGE_KEY_TARA_SESSION,
  STORAGE_KEY_ANALYTICS,
] as const;

const memoryStore = new Map<string, string>();
const collectionKeys = new Set<string>([
  STORAGE_KEY_TASKS, STORAGE_KEY_SESSIONS, STORAGE_KEY_APPS, STORAGE_KEY_MARKET_STATE,
  STORAGE_KEY_ACHIEVEMENTS, STORAGE_KEY_EXAMS, STORAGE_KEY_DECKS, STORAGE_KEY_PARTNERS, STORAGE_KEY_WELLBEING, STORAGE_KEY_ANALYTICS,
]);

function isLocalStorageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

async function isSecureStoreAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    if (typeof SecureStore.isAvailableAsync === 'function') {
      return await SecureStore.isAvailableAsync();
    }
    return false;
  } catch {
    return false;
  }
}

export async function getItemAsync(key: string): Promise<string | null> {
  if (Platform.OS === 'web' || isLocalStorageAvailable()) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Fallback to memoryStore
    }
    return memoryStore.get(key) ?? null;
  }

  if (collectionKeys.has(key)) {
    const saved = await AsyncStorage.getItem(key).catch(() => null);
    if (saved !== null) return saved;
    if (memoryStore.has(key)) return memoryStore.get(key) ?? null;
    // Fall through to read collections saved by earlier builds.
  }

  try {
    const available = await isSecureStoreAvailable();
    if (available) {
      return await SecureStore.getItemAsync(key);
    }
  } catch {
    // Fallback to memoryStore
  }

  return memoryStore.get(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web' || isLocalStorageAvailable()) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
    } catch {
      // Fallback to memoryStore
    }
    memoryStore.set(key, value);
    return;
  }

  if (collectionKeys.has(key)) {
    try {
      await AsyncStorage.setItem(key, value);
      return;
    } catch {
      memoryStore.set(key, value);
      return;
    }
  }

  try {
    const available = await isSecureStoreAvailable();
    if (available) {
      await SecureStore.setItemAsync(key, value);
      return;
    }
  } catch {
    // Fallback to memoryStore
  }

  memoryStore.set(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  if (Platform.OS === 'web' || isLocalStorageAvailable()) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore error
    }
    memoryStore.delete(key);
    return;
  }

  if (collectionKeys.has(key)) await AsyncStorage.removeItem(key).catch(() => {});

  try {
    const available = await isSecureStoreAvailable();
    if (available) {
      await SecureStore.deleteItemAsync(key);
      return;
    }
  } catch {
    // Fallback to memoryStore
  }

  memoryStore.delete(key);
}

export async function clearAllPersistedState() {
  await Promise.all(ALL_STORAGE_KEYS.map((key) => deleteItemAsync(key)));
}

// Restore collections together and surface storage failures instead of falling back to RAM.
export async function restoreLocalCollections(entries: [string, string][]) {
  if (entries.some(([key]) => !collectionKeys.has(key))) throw new Error('Unsupported backup storage key.');
  if (Platform.OS === 'web' || isLocalStorageAvailable()) {
    const storage = window.localStorage;
    const previous = entries.map(([key]) => [key, storage.getItem(key)] as const);
    try {
      for (const [key, value] of entries) storage.setItem(key, value);
    } catch (error) {
      for (const [key] of entries) storage.removeItem(key);
      for (const [key, value] of previous) if (value !== null) storage.setItem(key, value);
      throw error;
    }
  } else {
    const previous = await AsyncStorage.multiGet(entries.map(([key]) => key));
    try {
      await AsyncStorage.multiSet(entries);
    } catch (error) {
      await AsyncStorage.multiRemove(previous.filter(([, value]) => value === null).map(([key]) => key));
      await AsyncStorage.multiSet(previous.flatMap(([key, value]): [string, string][] => value === null ? [] : [[key, value]]));
      throw error;
    }
  }
  for (const [key] of entries) memoryStore.delete(key);
}
