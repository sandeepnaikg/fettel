import { LEARNING_TRACKS, type LearningTrackId } from '@/constants/learning';
import { prepareStudySource } from './source-ingestion';
import { sanitizeAIGeneratedText } from '@/lib/ai-guardrails';
import { aqaBiologyCourse, cardsFromNotes, studyTopicsFromText, type StudyCardDraft, type StudyCardEvidence, type StudyCourse, type StudyPack } from './study-card-drafts';
import { fetchTaraStudyPack, readTaraSession, requestTaraGuidance } from './tara-api';

export type StudySourceType = 'youtube' | 'pdf' | 'transcript' | 'topic';
export type ExplainLevel = 'school' | 'beginner' | 'intermediate' | 'advanced';

type SourceResult = 'ai' | 'fallback';

export interface ChapterPlanRequest {
  trackId?: LearningTrackId;
  sourceType: StudySourceType;
  sourceInput: string;
}

export interface ChapterPlanResult {
  title: string;
  summary: string;
  steps: string[];
  keyNotes: string[];
  source: SourceResult;
}

export interface DoubtRequest {
  trackId?: LearningTrackId;
  question: string;
  level: ExplainLevel;
}

export interface DoubtResult {
  answer: string;
  keyPoints: string[];
  source: SourceResult;
}

function getTrackLabel(trackId?: LearningTrackId) {
  if (!trackId) return 'General';
  return LEARNING_TRACKS.find((track) => track.id === trackId)?.label ?? 'General';
}

function sanitizeLines(lines: string[], min = 3, max = 8): string[] {
  const clean = lines
    .map((line) => line.trim().replace(/^[-*\d.)\s]+/, ''))
    .map((line) => sanitizeAIGeneratedText(line))
    .filter(Boolean);

  if (clean.length === 0) return [];
  return clean.slice(0, Math.max(min, Math.min(max, 10)));
}

function parseArray(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return sanitizeLines(parsed.map((item) => String(item)));
    }
  } catch {
    // continue
  }

  const match = trimmed.match(/\[[\s\S]*\]/);
  if (match) {
    try {
      const parsed = JSON.parse(match[0]);
      if (Array.isArray(parsed)) {
        return sanitizeLines(parsed.map((item) => String(item)));
      }
    } catch {
      // continue
    }
  }

  return sanitizeLines(trimmed.split(/\r?\n/));
}

interface StudyPackInput {
  mode: 'notes' | 'schedule' | 'recording';
  topic: string;
  course?: StudyCourse;
  text: string;
  attachment?: { name: string; mimeType: string; data: string };
}

function cleanStudyField(value: unknown, limit: number) {
  return typeof value === 'string' ? sanitizeAIGeneratedText(value).trim().slice(0, limit) : '';
}

function cleanStudyEvidence(value: unknown): StudyCardEvidence | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const { excerpt, source, assisted, page } = value as Partial<StudyCardEvidence>;
  if (typeof excerpt !== 'string' || !excerpt.trim() || excerpt.length > 450 || sanitizeAIGeneratedText(excerpt) !== excerpt) return undefined;
  if (source === 'pdf') {
    if (!Number.isInteger(page) || !page || page < 1 || page > 20) return undefined;
    return { excerpt, source, page, assisted: assisted === true };
  }
  if (source === 'notes' || source === 'transcript' || source === 'photo') return { excerpt, source, assisted: assisted === true };
}

export async function generateStudyPack(input: StudyPackInput, useOnline: boolean, signal: AbortSignal): Promise<StudyPack> {
  const source = input.text.trim();
  const title = input.topic.trim() || input.attachment?.name || (input.mode === 'schedule' ? 'Study schedule' : 'Study notes');
  const selectedSubject = input.course ? aqaBiologyCourse.label : input.topic.trim();
  const sourceTopics = studyTopicsFromText(source, input.topic, input.mode === 'schedule');
  if (!source && !input.attachment) throw new Error('Add something to study first.');

  if (!useOnline) {
    if (input.attachment) throw new Error('AI processing is unavailable. You can paste a schedule or transcript to make basic cards.');
    const cards = input.mode === 'schedule' ? [] : cardsFromNotes(source, selectedSubject || undefined);
    return {
      title,
      summary: input.mode === 'schedule' ? 'Check the topics found in your timetable.' : 'Basic cards made from the text you provided.',
      steps: input.mode === 'schedule' ? [
        'Find the earliest session in your schedule and identify its first topic.',
        'Use your notes to review the topic, then practise recalling the main ideas.'
      ] : [],
      topics: sourceTopics,
      cards,
      source: 'local',
    };
  }

  const session = await readTaraSession();
  if (!session) throw new Error('Sign in to use AI study packs.');
  const response = await fetchTaraStudyPack(input, session, signal);
  if (!response || typeof response !== 'object') throw new Error('The study pack could not be read. Try again.');
  const result = response as
    { title?: unknown; summary?: unknown; steps?: unknown; topics?: unknown; cards?: unknown; transcript?: unknown };

  const cards: StudyCardDraft[] = [];
  const questions = new Set<string>();
  if (Array.isArray(result?.cards)) {
    for (const item of result.cards.slice(0, 12) as (Partial<Record<keyof StudyCardDraft, unknown>> | null)[]) {
      const front = cleanStudyField(item?.front, 500);
      const back = cleanStudyField(item?.back, 1800);
      const subject = selectedSubject || cleanStudyField(item?.subject, 100);
      const kind = item?.kind;
      const evidence = cleanStudyEvidence(item?.evidence);
      const key = front.toLowerCase();
      if (!front || !back || !evidence || questions.has(key)) continue;
      questions.add(key);
      cards.push({
        front, back, subject: subject || undefined,
        kind: kind === 'concept' || kind === 'application' ? kind : 'recall',
        evidence,
      });
    }
  }

  const topics = Array.isArray(result.topics)
    ? [...new Set(result.topics.slice(0, 6).map((topic) => cleanStudyField(topic, 100)).filter(Boolean))]
    : [];
  const steps = Array.isArray(result.steps) ? result.steps.slice(0, 12).map((step) => cleanStudyField(step, 400)).filter(Boolean) : [];
  if (!cards.length && !topics.length && !steps.length && !sourceTopics.length) {
    throw new Error('No revision topics could be read. Try clearer notes or a recording with audible speech.');
  }

  return {
    title: cleanStudyField(result.title, 100) || title,
    summary: cleanStudyField(result.summary, 1800),
    steps,
    topics: topics.length ? topics : sourceTopics,
    cards,
    transcript: input.mode === 'recording' ? cleanStudyField(result.transcript, 24000) : undefined,
    source: 'ai',
  };
}


function buildFallbackPlan(request: ChapterPlanRequest): ChapterPlanResult {
  const track = getTrackLabel(request.trackId);
  const source = request.sourceInput.trim();
  const sourceName = request.sourceType.toUpperCase();
  const short = source.length > 80 ? `${source.slice(0, 77).trim()}...` : source;

  const steps = sanitizeLines([
    `Scan the ${sourceName} material and list top 5 concepts for ${track}.`,
    'Write one-page concise notes for formulas, definitions, and traps.',
    'Solve a short timed question set from the same topic.',
    'Create an error log and re-attempt mistakes after 24 hours.',
    'Convert weak subtopics into tomorrow priority tasks.',
  ]);

  return {
    title: `${track} Plan: ${short || 'New Chapter'}`,
    summary: `Structured fallback study plan generated from your ${request.sourceType} input for ${track}.`,
    steps,
    keyNotes: sanitizeLines([
      'Prioritize exam-weightage concepts first.',
      'Use active recall after each block.',
      'Track mistakes by concept not by chapter.',
      'Revise weak areas in spaced intervals.',
    ]),
    source: 'fallback',
  };
}

export async function generateChapterPlanFromSource(request: ChapterPlanRequest): Promise<ChapterPlanResult> {
  const cleanInput = request.sourceInput.trim();
  if (!cleanInput) {
    return {
      title: 'No source provided',
      summary: 'Add a source link or transcript to generate a study plan.',
      steps: [],
      keyNotes: [],
      source: 'fallback',
    };
  }

  const preparedSource = await prepareStudySource(request.sourceType, cleanInput);
  if (!preparedSource.promptInput) {
    return {
      title: 'No source provided',
      summary: 'Add a source link, transcript, PDF, or topic to generate a study plan.',
      steps: [],
      keyNotes: [],
      source: 'fallback',
    };
  }

  const track = getTrackLabel(request.trackId);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 65_000);
  try {
    const plan = await generateStudyPack({
      mode: 'notes',
      topic: track,
      text: preparedSource.promptInput.slice(0, 24000),
      attachment: preparedSource.inlineDocument ? { ...preparedSource.inlineDocument, name: 'Study document.pdf' } : undefined,
    }, true, controller.signal);
    return {
      title: plan.title,
      summary: plan.summary,
      steps: plan.steps,
      keyNotes: plan.cards.slice(0, 6).map(({ back }) => back),
      source: 'ai',
    };
  } catch {
    return buildFallbackPlan({
      ...request,
      sourceInput: preparedSource.fallbackInput || cleanInput,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function fallbackDoubtAnswer(request: DoubtRequest): DoubtResult {
  const levelPrefix: Record<ExplainLevel, string> = {
    school: 'School-level explanation',
    beginner: 'Beginner-friendly explanation',
    intermediate: 'Intermediate explanation',
    advanced: 'Advanced explanation',
  };

  const answer = [
    `${levelPrefix[request.level]} for ${getTrackLabel(request.trackId)}:`,
    'Break the question into definition, process, and final outcome.',
    'Focus on why the rule works, not just the final formula.',
    'Verify your understanding with one solved example and one self-test question.',
  ].join(' ');

  return {
    answer,
    keyPoints: [
      'Identify the core concept in one line.',
      'Map it to a known formula or principle.',
      'Run one quick example immediately.',
    ],
    source: 'fallback',
  };
}

export async function resolveDoubtExplanation(request: DoubtRequest): Promise<DoubtResult> {
  const question = request.question.trim();
  if (!question) {
    return {
      answer: 'Add your doubt first to generate an explanation.',
      keyPoints: [],
      source: 'fallback',
    };
  }

  const track = getTrackLabel(request.trackId);

  try {
    const prompt = [
      'You are an expert tutor.',
      `Track: ${track}`,
      `Explain level: ${request.level}`,
      `Student doubt: ${question}`,
      'Return valid JSON object with keys: answer (string), keyPoints (array of 3-5 bullets).',
      'Use concise, practical language and include one quick memory trick.',
    ].join('\n');

    const { text } = await requestTaraGuidance(prompt);
    const parsed = JSON.parse(text.replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, '')) as { answer?: string; keyPoints?: string[] };

    const keyPoints = parseArray(JSON.stringify(parsed.keyPoints ?? []));
    if (!parsed.answer || keyPoints.length === 0) {
      throw new Error('Incomplete answer from AI.');
    }

    return {
      answer: parsed.answer.trim(),
      keyPoints,
      source: 'ai',
    };
  } catch {
    return fallbackDoubtAnswer(request);
  }
}
