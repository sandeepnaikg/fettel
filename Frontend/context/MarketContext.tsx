import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import type { LearningTrackId } from '@/constants/learning';
import {
  buildSubjectDeck,
  getDueFlashcards,
  isFlashcardDeck,
  isStoredFlashcard,
  mergeLegacyFlashcardDecks,
  normaliseFlashcardLibrary,
  type Flashcard,
  type FlashcardDeck,
  type FlashcardLibrary,
} from '@/lib/flashcard-library';
import { cardsFromNotes, samePlannerCardSource, type PlannerCardBatch, type StudyCardDraft } from '@/lib/study-card-drafts';
import { scheduleReview, type ReviewGrade } from '@/lib/spaced-review';
import {
  DEFAULT_ALARM_AUDIO,
  DEFAULT_TIMER_AUDIO,
  type AudioPreference,
} from '@/constants/audio';
import {
  STORAGE_KEY_MARKET_STATE,
  getItemAsync,
  setItemAsync,
} from '@/constants/storage';
import {
  cancelNotificationAsync,
  parseAlarmTime,
  scheduleMissionAlarmNotificationAsync,
} from '@/lib/notifications';
import { useAppContext, type FlashcardDeckItem } from './AppContext';

export type { Flashcard, FlashcardDeck } from '@/lib/flashcard-library';

export type SourceType = 'youtube' | 'pdf' | 'transcript' | 'topic' | 'schedule';

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  trackId?: LearningTrackId;
  createdAt: number;
  updatedAt: number;
  sourceType?: SourceType;
  plannerSource?: PlannerCardBatch['source'];
}

export interface ExamPlan {
  id: string;
  examName: string;
  trackId?: LearningTrackId;
  examDate: string; // YYYY-MM-DD
  totalTopics: number;
  completedTopics: number;
  createdAt: number;
}

export interface MockTestResult {
  id: string;
  trackId?: LearningTrackId;
  scorePercent: number;
  weakTopics: string[];
  attemptedAt: number;
}

export interface BlockerProfile {
  id: string;
  name: string;
  description: string;
  lockedAppIds: string[];
  blockedWebsiteIds: string[];
  lockedAppLimitMinutes: number;
  frictionDelaySeconds: number;
}

export interface MissionAlarm {
  id: string;
  time: string; // HH:mm
  mission: string;
  linkedTaskTitle?: string;
  enabled: boolean;
  createdAt: number;
  notificationId?: string | null;
}

export interface WebsiteRule {
  id: string;
  label: string;
  domain: string;
  blocked: boolean;
}

interface MarketState extends FlashcardLibrary {
  studyNotes: StudyNote[];
  legacyDeckMigrationComplete: boolean;
  examPlans: ExamPlan[];
  mockTests: MockTestResult[];
  blockerProfiles: BlockerProfile[];
  websiteRules: WebsiteRule[];
  timerAudio: AudioPreference;
  alarmAudio: AudioPreference;
  activeProfileId: string | null;
  frictionEnabled: boolean;
  frictionDelaySeconds: number;
  streakFreezeCredits: number;
  recoveryDates: string[];
  missionAlarms: MissionAlarm[];
  lastSyncedAt: number | null;
}

interface MarketContextData {
  isLibraryLoaded: boolean;
  studyNotes: StudyNote[];
  flashcardDecks: FlashcardDeck[];
  flashcards: Flashcard[];
  dueFlashcards: Flashcard[];
  examPlans: ExamPlan[];
  mockTests: MockTestResult[];
  blockerProfiles: BlockerProfile[];
  websiteRules: WebsiteRule[];
  timerAudio: AudioPreference;
  alarmAudio: AudioPreference;
  activeProfileId: string | null;
  frictionEnabled: boolean;
  frictionDelaySeconds: number;
  streakFreezeCredits: number;
  recoveryDates: string[];
  missionAlarms: MissionAlarm[];
  lastSyncedAt: number | null;
  addStudyNote: (title: string, content: string, trackId?: LearningTrackId, sourceType?: SourceType) => StudyNote | null;
  updateStudyNote: (id: string, title: string, content: string) => void;
  deleteStudyNote: (id: string) => void;
  addFlashcardDeck: (title: string, subject: string, color?: string) => FlashcardDeck | null;
  addFlashcardToDeck: (deckId: string, front: string, back: string) => Flashcard | null;
  createFlashcardsFromText: (text: string, trackId?: LearningTrackId, sourceTitle?: string, deckId?: string) => Flashcard[];
  saveStudyCards: (title: string, content: string, drafts: StudyCardDraft[], sourceType?: SourceType, deckId?: string) => Flashcard[];
  savePlannerCards: (batch: PlannerCardBatch, trackId?: LearningTrackId) => { added: Flashcard[]; alreadySaved: boolean; deckId?: string };
  reviewFlashcard: (id: string, grade: ReviewGrade | boolean) => void;
  addExamPlan: (examName: string, examDate: string, totalTopics: number, trackId?: LearningTrackId) => void;
  updateExamProgress: (id: string, completedTopics: number) => void;
  deleteExamPlan: (id: string) => void;
  calculateAdaptiveTarget: (id: string, pendingTasksCount?: number) => number;
  addMockTestResult: (scorePercent: number, weakTopics: string[], trackId?: LearningTrackId) => void;
  applyRecoveryDay: () => boolean;
  grantFreezeCredits: (count?: number) => void;
  applyBlockerProfile: (profileId: string) => void;
  toggleWebsiteRule: (id: string) => void;
  updateTimerAudio: (updates: Partial<AudioPreference>) => void;
  updateAlarmAudio: (updates: Partial<AudioPreference>) => void;
  setFrictionSettings: (enabled: boolean, delaySeconds: number) => void;
  addMissionAlarm: (time: string, mission: string, linkedTaskTitle?: string) => void;
  toggleMissionAlarm: (id: string) => void;
  removeMissionAlarm: (id: string) => void;
  resetMarketState: () => Promise<void>;
  exportKnowledgeSnapshot: () => string;
  importKnowledgeSnapshot: (raw: string, options?: { validateOnly?: boolean }) => { ok: boolean; message: string };
  prepareLegacyFlashcardRestore: (decks: readonly FlashcardDeckItem[]) => string;
  importLegacyFlashcardDecks: (decks: readonly FlashcardDeckItem[]) => void;
  applyPreparedKnowledgeRestore: (storageValue: string) => void;
  markLocalSync: () => void;
  generateWeeklyReport: () => string;
}

const DEFAULT_BLOCKER_PROFILES: BlockerProfile[] = [
  {
    id: 'study',
    name: 'Study',
    description: 'Balanced shielding for regular classes, revision, and homework blocks.',
    lockedAppIds: ['a1', 'a2', 'a3'],
    blockedWebsiteIds: ['w1', 'w2', 'w3'],
    lockedAppLimitMinutes: 45,
    frictionDelaySeconds: 10,
  },
  {
    id: 'sleep',
    name: 'Sleep',
    description: 'Quiets late-night dopamine loops and keeps your wind-down clean.',
    lockedAppIds: ['a1', 'a2', 'a3', 'a4'],
    blockedWebsiteIds: ['w1', 'w2', 'w4'],
    lockedAppLimitMinutes: 20,
    frictionDelaySeconds: 15,
  },
  {
    id: 'exam',
    name: 'Exam',
    description: 'Maximum protection for test week, deadline crunches, and deep work sprints.',
    lockedAppIds: ['a1', 'a2', 'a3', 'a4'],
    blockedWebsiteIds: ['w1', 'w2', 'w3', 'w4', 'w5'],
    lockedAppLimitMinutes: 15,
    frictionDelaySeconds: 30,
  },
  {
    id: 'recovery',
    name: 'Recovery',
    description: 'Gentle reset after relapse or distraction-heavy days.',
    lockedAppIds: ['a1', 'a2'],
    blockedWebsiteIds: ['w1', 'w3'],
    lockedAppLimitMinutes: 30,
    frictionDelaySeconds: 20,
  },
];

const DEFAULT_WEBSITE_RULES: WebsiteRule[] = [
  { id: 'w1', label: 'Instagram', domain: 'instagram.com', blocked: true },
  { id: 'w2', label: 'YouTube Shorts', domain: 'youtube.com/shorts', blocked: true },
  { id: 'w3', label: 'Reddit', domain: 'reddit.com', blocked: false },
  { id: 'w4', label: 'X / Twitter', domain: 'x.com', blocked: false },
  { id: 'w5', label: 'Web WhatsApp', domain: 'web.whatsapp.com', blocked: false },
];

const DEFAULT_MARKET_STATE: MarketState = {
  studyNotes: [],
  flashcardDecks: [],
  flashcards: [],
  legacyDeckMigrationComplete: false,
  examPlans: [],
  mockTests: [],
  blockerProfiles: DEFAULT_BLOCKER_PROFILES,
  websiteRules: DEFAULT_WEBSITE_RULES,
  timerAudio: DEFAULT_TIMER_AUDIO,
  alarmAudio: DEFAULT_ALARM_AUDIO,
  activeProfileId: null,
  frictionEnabled: true,
  frictionDelaySeconds: 10,
  streakFreezeCredits: 2,
  recoveryDates: [],
  missionAlarms: [],
  lastSyncedAt: null,
};

const MarketContext = createContext<MarketContextData>({} as MarketContextData);

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function createId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}

function parseWeakTopics(rawTopics: string[]): string[] {
  return rawTopics
    .map((topic) => topic.trim())
    .filter((topic) => topic.length > 0)
    .slice(0, 10);
}

function buildFlashcards(drafts: StudyCardDraft[], options: { trackId?: LearningTrackId; sourceTitle?: string; deckId?: string; subject?: string }): Flashcard[] {
  const now = Date.now();
  return drafts.filter((draft) => draft.front.trim() && draft.back.trim()).slice(0, 12).map((draft, index) => ({
      ...draft,
      subject: draft.subject?.trim() || options.subject,
      id: createId(`card_${index}`),
      deckId: buildSubjectDeck(draft.subject || options.subject, options.deckId).id,
      trackId: options.trackId,
      sourceTitle: options.sourceTitle,
      dueAt: now,
      intervalDays: 1,
      ease: 2.0,
      reviews: 0,
      correctReviews: 0,
  }));
}

function appendFlashcards(library: FlashcardLibrary, additions: readonly Flashcard[]): FlashcardLibrary {
  const decks = new Map(library.flashcardDecks.map((deck) => [deck.id, deck]));
  for (const card of additions) {
    if (!decks.has(card.deckId)) decks.set(card.deckId, buildSubjectDeck(card.subject, card.deckId));
  }
  return { flashcardDecks: [...decks.values()], flashcards: [...additions, ...library.flashcards] };
}

function migrateLegacyDecks(state: MarketState, legacyDecks: readonly FlashcardDeckItem[]): MarketState {
  return { ...state, ...mergeLegacyFlashcardDecks(state, legacyDecks), legacyDeckMigrationComplete: true };
}

function normalizeMarketState(value: unknown): MarketState {
  if (!value || typeof value !== 'object') {
    return DEFAULT_MARKET_STATE;
  }

  const parsed = value as Partial<MarketState>;
  const defaultProfilesById = new Map(DEFAULT_BLOCKER_PROFILES.map((profile) => [profile.id, profile]));
  const normalizedProfiles = Array.isArray(parsed.blockerProfiles) && parsed.blockerProfiles.length > 0
    ? parsed.blockerProfiles.map((profile, index) => {
        const fallback = defaultProfilesById.get(profile.id ?? '') ?? DEFAULT_BLOCKER_PROFILES[index] ?? DEFAULT_BLOCKER_PROFILES[0];
        return {
          id: profile.id ?? fallback.id,
          name: profile.name ?? fallback.name,
          description: profile.description ?? fallback.description,
          lockedAppIds: Array.isArray(profile.lockedAppIds) ? profile.lockedAppIds : fallback.lockedAppIds,
          blockedWebsiteIds: Array.isArray((profile as Partial<BlockerProfile>).blockedWebsiteIds)
            ? (profile as Partial<BlockerProfile>).blockedWebsiteIds ?? fallback.blockedWebsiteIds
            : fallback.blockedWebsiteIds,
          lockedAppLimitMinutes: Number.isFinite(profile.lockedAppLimitMinutes)
            ? clamp(Math.round(Number(profile.lockedAppLimitMinutes)), 10, 240)
            : fallback.lockedAppLimitMinutes,
          frictionDelaySeconds: Number.isFinite((profile as Partial<BlockerProfile>).frictionDelaySeconds)
            ? clamp(Math.round(Number((profile as Partial<BlockerProfile>).frictionDelaySeconds)), 3, 30)
            : fallback.frictionDelaySeconds,
        };
      })
    : DEFAULT_BLOCKER_PROFILES;

  const normalizedWebsiteRules = Array.isArray(parsed.websiteRules) && parsed.websiteRules.length > 0
    ? parsed.websiteRules.map((rule, index) => {
        const fallback = DEFAULT_WEBSITE_RULES[index] ?? DEFAULT_WEBSITE_RULES[0];
        return {
          id: rule.id ?? fallback.id,
          label: rule.label ?? fallback.label,
          domain: rule.domain ?? fallback.domain,
          blocked: typeof rule.blocked === 'boolean' ? rule.blocked : fallback.blocked,
        };
      })
    : DEFAULT_WEBSITE_RULES;

  const normalizeAudioPreference = (value: unknown, fallback: AudioPreference): AudioPreference => {
    if (!value || typeof value !== 'object') {
      return fallback;
    }

    const parsedPreference = value as Partial<AudioPreference>;
    return {
      presetId: typeof parsedPreference.presetId === 'string' ? parsedPreference.presetId : fallback.presetId,
      customSoundUri: typeof parsedPreference.customSoundUri === 'string' ? parsedPreference.customSoundUri : fallback.customSoundUri,
      customLabel: typeof parsedPreference.customLabel === 'string' ? parsedPreference.customLabel : fallback.customLabel,
      boostMode: typeof parsedPreference.boostMode === 'boolean' ? parsedPreference.boostMode : fallback.boostMode,
      mathUnlockEnabled: typeof parsedPreference.mathUnlockEnabled === 'boolean'
        ? parsedPreference.mathUnlockEnabled
        : fallback.mathUnlockEnabled,
    };
  };

  return {
    studyNotes: Array.isArray(parsed.studyNotes) ? parsed.studyNotes : [],
    ...normaliseFlashcardLibrary(
      Array.isArray(parsed.flashcardDecks) ? parsed.flashcardDecks : [],
      Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
    ),
    legacyDeckMigrationComplete: parsed.legacyDeckMigrationComplete === true,
    examPlans: Array.isArray(parsed.examPlans) ? parsed.examPlans : [],
    mockTests: Array.isArray(parsed.mockTests) ? parsed.mockTests : [],
    blockerProfiles: normalizedProfiles,
    websiteRules: normalizedWebsiteRules,
    timerAudio: normalizeAudioPreference(parsed.timerAudio, DEFAULT_TIMER_AUDIO),
    alarmAudio: normalizeAudioPreference(parsed.alarmAudio, DEFAULT_ALARM_AUDIO),
    activeProfileId: typeof parsed.activeProfileId === 'string' ? parsed.activeProfileId : null,
    frictionEnabled: typeof parsed.frictionEnabled === 'boolean' ? parsed.frictionEnabled : true,
    frictionDelaySeconds: Number.isFinite(parsed.frictionDelaySeconds)
      ? clamp(Math.round(Number(parsed.frictionDelaySeconds)), 3, 30)
      : 10,
    streakFreezeCredits: Number.isFinite(parsed.streakFreezeCredits)
      ? clamp(Math.round(Number(parsed.streakFreezeCredits)), 0, 20)
      : 2,
    recoveryDates: Array.isArray(parsed.recoveryDates) ? parsed.recoveryDates : [],
    missionAlarms: Array.isArray(parsed.missionAlarms)
      ? parsed.missionAlarms.map((alarm) => ({
          id: alarm.id ?? createId('alarm'),
          time: typeof alarm.time === 'string' ? alarm.time : '06:00',
          mission: typeof alarm.mission === 'string' ? alarm.mission : 'Complete your mission before distractions.',
          linkedTaskTitle: typeof alarm.linkedTaskTitle === 'string' ? alarm.linkedTaskTitle : undefined,
          enabled: typeof alarm.enabled === 'boolean' ? alarm.enabled : true,
          createdAt: Number.isFinite(alarm.createdAt) ? Number(alarm.createdAt) : Date.now(),
          notificationId: typeof (alarm as Partial<MissionAlarm>).notificationId === 'string'
            ? (alarm as Partial<MissionAlarm>).notificationId ?? null
            : null,
        }))
      : [],
    lastSyncedAt: Number.isFinite(parsed.lastSyncedAt) ? Number(parsed.lastSyncedAt) : null,
  };
}

function parseKnowledgeSnapshot(raw: string): MarketState {
  const snapshot = JSON.parse(raw) as { version?: unknown; state?: Partial<MarketState> } | null;
  const state = snapshot?.state;
  if (snapshot?.version !== 1 || !state || !Array.isArray(state.studyNotes) ||
      !state.studyNotes.every((note) => note && typeof note.id === 'string' && typeof note.title === 'string' &&
        typeof note.content === 'string' && Number.isFinite(note.updatedAt)) ||
      !Array.isArray(state.flashcards) || !state.flashcards.every(isStoredFlashcard) ||
      (state.flashcardDecks !== undefined && (!Array.isArray(state.flashcardDecks) || !state.flashcardDecks.every(isFlashcardDeck))) ||
      !Array.isArray(state.examPlans) || !Array.isArray(state.mockTests)) {
    throw new Error('Snapshot format invalid.');
  }

  const normalized = normalizeMarketState(state);
  return {
    ...normalized,
    legacyDeckMigrationComplete: true,
    missionAlarms: normalized.missionAlarms.map((alarm) => ({ ...alarm, notificationId: null })),
  };
}

export function prepareKnowledgeSnapshot(raw: string): { ok: true; storageValue: string } | { ok: false; message: string } {
  try {
    return { ok: true, storageValue: JSON.stringify(parseKnowledgeSnapshot(raw)) };
  } catch {
    return { ok: false, message: 'Could not read this knowledge backup.' };
  }
}

async function loadState(): Promise<MarketState> {
  try {
    const raw = await getItemAsync(STORAGE_KEY_MARKET_STATE);
    if (!raw) return DEFAULT_MARKET_STATE;
    return normalizeMarketState(JSON.parse(raw));
  } catch {
    return DEFAULT_MARKET_STATE;
  }
}

async function saveState(state: MarketState) {
  try {
    await setItemAsync(STORAGE_KEY_MARKET_STATE, JSON.stringify(state));
  } catch {
    // Ignore persistence failures and keep app functional.
  }
}

function daysUntil(dateKey: string) {
  const now = new Date();
  const target = new Date(`${dateKey}T00:00:00`);
  const diffMs = target.getTime() - now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil(diffMs / 86400000));
}

export function MarketProvider({ children }: { children: ReactNode }) {
  const {
    isAppLoaded,
    decks: legacyDecks,
    blockedApps,
    toggleAppLock,
    updateAppDailyLimit,
    tasks,
    sessionHistory,
    daysConsecutive,
    recordSession,
  } = useAppContext();

  const [state, setState] = useState<MarketState>(DEFAULT_MARKET_STATE);
  const [loaded, setLoaded] = useState(false);
  const [reviewTime, setReviewTime] = useState(Date.now);

  useEffect(() => {
    if (!isAppLoaded || loaded) return;
    let active = true;
    void loadState().then((saved) => {
      if (!active) return;
      setReviewTime(Date.now());
      setState(saved.legacyDeckMigrationComplete ? saved : migrateLegacyDecks(saved, legacyDecks));
      setLoaded(true);
    });
    return () => { active = false; };
  }, [isAppLoaded, legacyDecks, loaded]);

  useEffect(() => {
    if (!loaded) return;
    saveState(state);
  }, [state, loaded]);

  useEffect(() => {
    if (!loaded) return;

    const alarmsNeedingSync = state.missionAlarms.filter((alarm) => (
      alarm.enabled
      && !alarm.notificationId
      && parseAlarmTime(alarm.time)
    ));
    const alarmsToCancel = state.missionAlarms.filter((alarm) => !alarm.enabled && alarm.notificationId);

    if (alarmsNeedingSync.length === 0 && alarmsToCancel.length === 0) {
      return;
    }

    let cancelled = false;

    void (async () => {
      for (const alarm of alarmsToCancel) {
        await cancelNotificationAsync(alarm.notificationId);
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          missionAlarms: prev.missionAlarms.map((item) => (
            item.id === alarm.id ? { ...item, notificationId: null } : item
          )),
        }));
      }

      for (const alarm of alarmsNeedingSync) {
        const notificationId = await scheduleMissionAlarmNotificationAsync({
          alarmId: alarm.id,
          time: alarm.time,
          mission: alarm.mission,
          linkedTaskTitle: alarm.linkedTaskTitle,
        });

        if (!notificationId || cancelled) continue;

        setState((prev) => ({
          ...prev,
          missionAlarms: prev.missionAlarms.map((item) => (
            item.id === alarm.id && item.enabled && !item.notificationId
              ? { ...item, notificationId }
              : item
          )),
        }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loaded, state.missionAlarms]);

  const dueFlashcards = useMemo(
    () => getDueFlashcards(state.flashcards, reviewTime),
    [state.flashcards, reviewTime]
  );

  useEffect(() => {
    if (!state.flashcards.length) return;
    const timer = setInterval(() => setReviewTime(Date.now()), 30_000);
    const foreground = AppState.addEventListener('change', (status) => {
      if (status === 'active') setReviewTime(Date.now());
    });
    return () => {
      clearInterval(timer);
      foreground.remove();
    };
  }, [state.flashcards.length]);

  const addStudyNote = useCallback((title: string, content: string, trackId?: LearningTrackId, sourceType?: SourceType) => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) return null;

    const now = Date.now();
    const note: StudyNote = {
      id: createId('note'),
      title: cleanTitle,
      content: cleanContent,
      trackId,
      sourceType,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      studyNotes: [note, ...prev.studyNotes].slice(0, 300),
    }));

    return note;
  }, []);

  const updateStudyNote = useCallback((id: string, title: string, content: string) => {
    setState((prev) => ({
      ...prev,
      studyNotes: prev.studyNotes.map((note) => {
        if (note.id !== id) return note;
        return {
          ...note,
          title: title.trim() || note.title,
          content: content.trim() || note.content,
          updatedAt: Date.now(),
        };
      }),
    }));
  }, []);

  const deleteStudyNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      studyNotes: prev.studyNotes.filter((note) => note.id !== id),
      flashcards: prev.flashcards.filter((card) => card.sourceTitle !== id),
    }));
  }, []);

  const addFlashcardDeck = useCallback((title: string, subject: string, color?: string) => {
    if (!loaded || !title.trim()) return null;
    const deck = { ...buildSubjectDeck(subject, createId('deck')), title: title.trim(), ...(color && { color }) };
    setState((prev) => ({ ...prev, flashcardDecks: [...prev.flashcardDecks, deck] }));
    return deck;
  }, [loaded]);

  const addFlashcardToDeck = useCallback((deckId: string, front: string, back: string) => {
    const deck = state.flashcardDecks.find(({ id }) => deckId === id);
    if (!loaded || !deck) return null;
    const [card] = buildFlashcards([{ front: front.trim(), back: back.trim(), subject: deck.subject }], { deckId });
    if (!card) return null;
    setReviewTime(Date.now());
    setState((prev) => ({ ...prev, ...appendFlashcards(prev, [card]) }));
    return card;
  }, [loaded, state.flashcardDecks]);

  const createFlashcardsFromText = useCallback((text: string, trackId?: LearningTrackId, sourceTitle?: string, deckId?: string) => {
    if (!loaded) return [];
    const cards = buildFlashcards(cardsFromNotes(text), { trackId, sourceTitle, deckId });
    if (cards.length === 0) return [];

    setReviewTime(Date.now());
    setState((prev) => ({ ...prev, ...appendFlashcards(prev, cards) }));

    return cards;
  }, [loaded]);

  const saveStudyCards = useCallback((title: string, content: string, drafts: StudyCardDraft[], sourceType?: SourceType, deckId?: string) => {
    if (!loaded) return [];
    const now = Date.now();
    const note: StudyNote = {
      id: createId('note'),
      title: title.trim(),
      content: content.trim(),
      sourceType,
      createdAt: now,
      updatedAt: now,
    };
    const cards = buildFlashcards(drafts, { sourceTitle: note.id, deckId });
    if (!note.title || !note.content || !cards.length) return [];

    setReviewTime(Date.now());
    setState((prev) => ({
      ...prev,
      studyNotes: [note, ...prev.studyNotes].slice(0, 300),
      ...appendFlashcards(prev, cards),
    }));
    return cards;
  }, [loaded]);

  const savePlannerCards = useCallback((batch: PlannerCardBatch, trackId?: LearningTrackId) => {
    if (!loaded || !batch.title.trim() || !batch.content.trim()) return { added: [], alreadySaved: false };
    const findSource = (notes: StudyNote[]) => notes.find((note) => note.trackId === trackId && samePlannerCardSource(batch, note));
    const previous = findSource(state.studyNotes);
    const previousCard = previous && state.flashcards.find((card) => card.sourceTitle === previous.id);
    if (previousCard) return { added: [], alreadySaved: true, deckId: previousCard.deckId };

    const now = Date.now();
    const note: StudyNote = {
      id: createId('note'),
      title: batch.title.trim(),
      content: batch.content.trim(),
      sourceType: 'topic',
      plannerSource: batch.source,
      trackId,
      createdAt: now,
      updatedAt: now,
    };
    const added = buildFlashcards(batch.cards, { trackId, sourceTitle: note.id });
    if (!added.length) return { added, alreadySaved: false };
    setReviewTime(Date.now());
    setState((prev) => {
      const existing = findSource(prev.studyNotes);
      if (existing && prev.flashcards.some((card) => card.sourceTitle === existing.id)) return prev;
      return {
        ...prev,
        studyNotes: [note, ...prev.studyNotes].slice(0, 300),
        ...appendFlashcards(prev, added),
      };
    });
    return { added, alreadySaved: false, deckId: added[0].deckId };
  }, [loaded, state.flashcards, state.studyNotes]);

  const reviewFlashcard = useCallback((id: string, rating: ReviewGrade | boolean) => {
    const grade = rating === true ? 'good' : rating === false ? 'again' : rating;
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      flashcards: prev.flashcards.map((card) => {
        if (card.id !== id || card.example || card.dueAt > now) return card;

        return {
          ...card,
          ...scheduleReview(card, grade, now),
          reviews: card.reviews + 1,
          correctReviews: card.correctReviews + (grade === 'again' ? 0 : 1),
          lastReviewedAt: now,
        };
      }),
    }));
  }, []);

  const addExamPlan = useCallback((examName: string, examDate: string, totalTopics: number, trackId?: LearningTrackId) => {
    const cleanName = examName.trim();
    if (!cleanName || !examDate) return;

    const safeTotal = clamp(Math.round(totalTopics), 1, 3000);

    const plan: ExamPlan = {
      id: createId('exam'),
      examName: cleanName,
      trackId,
      examDate,
      totalTopics: safeTotal,
      completedTopics: 0,
      createdAt: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      examPlans: [plan, ...prev.examPlans].slice(0, 40),
    }));
  }, []);

  const updateExamProgress = useCallback((id: string, completedTopics: number) => {
    setState((prev) => ({
      ...prev,
      examPlans: prev.examPlans.map((plan) => {
        if (plan.id !== id) return plan;
        return {
          ...plan,
          completedTopics: clamp(Math.round(completedTopics), 0, plan.totalTopics),
        };
      }),
    }));
  }, []);

  const deleteExamPlan = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      examPlans: prev.examPlans.filter((plan) => plan.id !== id),
    }));
  }, []);

  const calculateAdaptiveTarget = useCallback((id: string, pendingTasksCount = 0) => {
    const plan = state.examPlans.find((item) => item.id === id);
    if (!plan) return 0;

    const daysLeft = Math.max(daysUntil(plan.examDate), 1);
    const remainingTopics = Math.max(plan.totalTopics - plan.completedTopics, 0);
    const pendingWeight = Math.ceil(Math.max(0, pendingTasksCount) / 4);
    return Math.max(1, Math.ceil((remainingTopics + pendingWeight) / daysLeft));
  }, [state.examPlans]);

  const addMockTestResult = useCallback((scorePercent: number, weakTopics: string[], trackId?: LearningTrackId) => {
    const safeScore = clamp(Math.round(scorePercent), 0, 100);
    const normalizedTopics = parseWeakTopics(weakTopics);

    const result: MockTestResult = {
      id: createId('mock'),
      trackId,
      scorePercent: safeScore,
      weakTopics: normalizedTopics,
      attemptedAt: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      mockTests: [result, ...prev.mockTests].slice(0, 120),
    }));
  }, []);

  const applyRecoveryDay = useCallback(() => {
    const today = todayKey();
    let applied = false;

    setState((prev) => {
      if (prev.streakFreezeCredits <= 0 || prev.recoveryDates.includes(today)) {
        return prev;
      }

      applied = true;
      return {
        ...prev,
        streakFreezeCredits: prev.streakFreezeCredits - 1,
        recoveryDates: [today, ...prev.recoveryDates].slice(0, 120),
      };
    });

    if (applied) {
      recordSession(1);
    }

    return applied;
  }, [recordSession]);

  const grantFreezeCredits = useCallback((count = 1) => {
    const safeCount = clamp(Math.round(count), 1, 10);
    setState((prev) => ({
      ...prev,
      streakFreezeCredits: clamp(prev.streakFreezeCredits + safeCount, 0, 40),
    }));
  }, []);

  const applyBlockerProfile = useCallback((profileId: string) => {
    const profile = state.blockerProfiles.find((item) => item.id === profileId);
    if (!profile) return;

    blockedApps.forEach((app) => {
      const shouldLock = profile.lockedAppIds.includes(app.id);
      if (app.locked !== shouldLock) {
        toggleAppLock(app.id);
      }
      if (shouldLock) {
        updateAppDailyLimit(app.id, profile.lockedAppLimitMinutes);
      }
    });

    setState((prev) => ({
      ...prev,
      websiteRules: prev.websiteRules.map((rule) => ({
        ...rule,
        blocked: profile.blockedWebsiteIds.includes(rule.id),
      })),
      activeProfileId: profileId,
      frictionEnabled: true,
      frictionDelaySeconds: profile.frictionDelaySeconds,
    }));
  }, [blockedApps, state.blockerProfiles, toggleAppLock, updateAppDailyLimit]);

  const toggleWebsiteRule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      websiteRules: prev.websiteRules.map((rule) => (
        rule.id === id ? { ...rule, blocked: !rule.blocked } : rule
      )),
    }));
  }, []);

  const updateTimerAudio = useCallback((updates: Partial<AudioPreference>) => {
    setState((prev) => ({
      ...prev,
      timerAudio: {
        ...prev.timerAudio,
        ...updates,
      },
    }));
  }, []);

  const updateAlarmAudio = useCallback((updates: Partial<AudioPreference>) => {
    setState((prev) => ({
      ...prev,
      alarmAudio: {
        ...prev.alarmAudio,
        ...updates,
      },
    }));
  }, []);

  const setFrictionSettings = useCallback((enabled: boolean, delaySeconds: number) => {
    setState((prev) => ({
      ...prev,
      frictionEnabled: enabled,
      frictionDelaySeconds: clamp(Math.round(delaySeconds), 3, 30),
    }));
  }, []);

  const addMissionAlarm = useCallback((time: string, mission: string, linkedTaskTitle?: string) => {
    const cleanTime = time.trim();
    const cleanMission = mission.trim();
    if (!cleanTime || !cleanMission) return;

    const alarm: MissionAlarm = {
      id: createId('alarm'),
      time: cleanTime,
      mission: cleanMission,
      linkedTaskTitle: linkedTaskTitle?.trim() || undefined,
      enabled: true,
      createdAt: Date.now(),
      notificationId: null,
    };

    setState((prev) => ({
      ...prev,
      missionAlarms: [alarm, ...prev.missionAlarms].slice(0, 50),
    }));
  }, []);

  const toggleMissionAlarm = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      missionAlarms: prev.missionAlarms.map((alarm) => {
        if (alarm.id !== id) return alarm;
        return { ...alarm, enabled: !alarm.enabled };
      }),
    }));
  }, []);

  const removeMissionAlarm = useCallback((id: string) => {
    const alarm = state.missionAlarms.find((item) => item.id === id);

    setState((prev) => ({
      ...prev,
      missionAlarms: prev.missionAlarms.filter((item) => item.id !== id),
    }));

    void cancelNotificationAsync(alarm?.notificationId);
  }, [state.missionAlarms]);

  const resetMarketState = useCallback(async () => {
    await Promise.all(state.missionAlarms.map((alarm) => cancelNotificationAsync(alarm.notificationId)));
    const emptyState = { ...DEFAULT_MARKET_STATE, legacyDeckMigrationComplete: true };
    setState(emptyState);
    await saveState(emptyState);
  }, [state.missionAlarms]);

  const exportKnowledgeSnapshot = useCallback(() => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    };
    return JSON.stringify(payload, null, 2);
  }, [state]);

  const applyPreparedKnowledgeRestore = useCallback((storageValue: string) => {
    const restored = JSON.parse(storageValue) as MarketState;
    const keptNotificationIds = new Set(restored.missionAlarms.map((alarm) => alarm.notificationId));
    void Promise.all(state.missionAlarms
      .filter((alarm) => !keptNotificationIds.has(alarm.notificationId))
      .map((alarm) => cancelNotificationAsync(alarm.notificationId)));
    setReviewTime(Date.now());
    setState(restored);
  }, [state.missionAlarms]);

  const importKnowledgeSnapshot = useCallback((raw: string, options?: { validateOnly?: boolean }) => {
    try {
      const prepared = prepareKnowledgeSnapshot(raw);
      if (!prepared.ok) return prepared;
      if (!options?.validateOnly) applyPreparedKnowledgeRestore(prepared.storageValue);
      return { ok: true, message: options?.validateOnly ? 'Knowledge backup is valid.' : 'Knowledge backup restored.' };
    } catch {
      return { ok: false, message: 'Could not parse JSON snapshot.' };
    }
  }, [applyPreparedKnowledgeRestore]);

  const prepareLegacyFlashcardRestore = useCallback((decks: readonly FlashcardDeckItem[]) =>
    JSON.stringify(migrateLegacyDecks(state, decks)), [state]);

  const importLegacyFlashcardDecks = useCallback((decks: readonly FlashcardDeckItem[]) => {
    setReviewTime(Date.now());
    setState((prev) => migrateLegacyDecks(prev, decks));
  }, []);

  const markLocalSync = useCallback(() => {
    setState((prev) => ({
      ...prev,
      lastSyncedAt: Date.now(),
    }));
  }, []);

  const generateWeeklyReport = useCallback(() => {
    const weeklySessions = sessionHistory.slice(0, 7);
    const weeklyMinutes = weeklySessions.reduce((sum, day) => sum + day.minutes, 0);
    const completedTasks = tasks.filter((task) => task.isCompleted).length;
    const pendingTasks = tasks.filter((task) => !task.isCompleted).length;
    const avgMock = state.mockTests.length > 0
      ? Math.round(state.mockTests.reduce((sum, item) => sum + item.scorePercent, 0) / state.mockTests.length)
      : 0;

    return [
      'Weekly Progress Report',
      `Date: ${new Date().toLocaleDateString()}`,
      `Focus streak: ${daysConsecutive} days`,
      `Focused minutes (last 7 sessions): ${weeklyMinutes}`,
      `Tasks completed: ${completedTasks}`,
      `Tasks pending: ${pendingTasks}`,
      `Mock test average: ${avgMock}%`,
      `Flashcards due now: ${dueFlashcards.length}`,
      `Recovery credits left: ${state.streakFreezeCredits}`,
      `Active blocker profile: ${state.blockerProfiles.find((profile) => profile.id === state.activeProfileId)?.name ?? 'None'}`,
    ].join('\n');
  }, [
    sessionHistory,
    tasks,
    state.mockTests,
    daysConsecutive,
    dueFlashcards.length,
    state.streakFreezeCredits,
    state.blockerProfiles,
    state.activeProfileId,
  ]);

  const value = useMemo<MarketContextData>(() => ({
    isLibraryLoaded: loaded,
    studyNotes: state.studyNotes,
    flashcardDecks: state.flashcardDecks,
    flashcards: state.flashcards,
    dueFlashcards,
    examPlans: state.examPlans,
    mockTests: state.mockTests,
    blockerProfiles: state.blockerProfiles,
    websiteRules: state.websiteRules,
    timerAudio: state.timerAudio,
    alarmAudio: state.alarmAudio,
    activeProfileId: state.activeProfileId,
    frictionEnabled: state.frictionEnabled,
    frictionDelaySeconds: state.frictionDelaySeconds,
    streakFreezeCredits: state.streakFreezeCredits,
    recoveryDates: state.recoveryDates,
    missionAlarms: state.missionAlarms,
    lastSyncedAt: state.lastSyncedAt,
    addStudyNote,
    updateStudyNote,
    deleteStudyNote,
    addFlashcardDeck,
    addFlashcardToDeck,
    createFlashcardsFromText,
    saveStudyCards,
    savePlannerCards,
    reviewFlashcard,
    addExamPlan,
    updateExamProgress,
    deleteExamPlan,
    calculateAdaptiveTarget,
    addMockTestResult,
    applyRecoveryDay,
    grantFreezeCredits,
    applyBlockerProfile,
    toggleWebsiteRule,
    updateTimerAudio,
    updateAlarmAudio,
    setFrictionSettings,
    addMissionAlarm,
    toggleMissionAlarm,
    removeMissionAlarm,
    resetMarketState,
    exportKnowledgeSnapshot,
    importKnowledgeSnapshot,
    prepareLegacyFlashcardRestore,
    importLegacyFlashcardDecks,
    applyPreparedKnowledgeRestore,
    markLocalSync,
    generateWeeklyReport,
  }), [
    state,
    loaded,
    dueFlashcards,
    addStudyNote,
    updateStudyNote,
    deleteStudyNote,
    addFlashcardDeck,
    addFlashcardToDeck,
    createFlashcardsFromText,
    saveStudyCards,
    savePlannerCards,
    reviewFlashcard,
    addExamPlan,
    updateExamProgress,
    deleteExamPlan,
    calculateAdaptiveTarget,
    addMockTestResult,
    applyRecoveryDay,
    grantFreezeCredits,
    applyBlockerProfile,
    toggleWebsiteRule,
    updateTimerAudio,
    updateAlarmAudio,
    setFrictionSettings,
    addMissionAlarm,
    toggleMissionAlarm,
    removeMissionAlarm,
    resetMarketState,
    exportKnowledgeSnapshot,
    importKnowledgeSnapshot,
    prepareLegacyFlashcardRestore,
    importLegacyFlashcardDecks,
    applyPreparedKnowledgeRestore,
    markLocalSync,
    generateWeeklyReport,
  ]);

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export const useMarketContext = () => useContext(MarketContext);
