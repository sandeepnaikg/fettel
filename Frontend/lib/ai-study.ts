import { LEARNING_TRACKS, type LearningTrackId } from '@/constants/learning';
import { prepareStudySource } from './source-ingestion';
import { sanitizeAIGeneratedText } from '@/lib/ai-guardrails';

export type StudySourceType = 'youtube' | 'pdf' | 'transcript' | 'topic';
export type ExplainLevel = 'school' | 'beginner' | 'intermediate' | 'advanced';

type SourceResult = 'ai' | 'fallback';

interface GeminiPartText {
  text: string;
}

interface GeminiPartInlineData {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

type GeminiPart = GeminiPartText | GeminiPartInlineData;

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

const MODEL_NAME = 'gemini-2.5-flash';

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

async function callGemini(parts: GeminiPart[], apiKey: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.35,
          topP: 0.9,
          maxOutputTokens: 700,
        },
      }),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message ?? 'AI request failed');
  }

  const text = data?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? '')
    .join('\n')
    .trim() ?? '';

  return text;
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

  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildFallbackPlan({
      ...request,
      sourceInput: preparedSource.fallbackInput || cleanInput,
    });
  }

  const track = getTrackLabel(request.trackId);

  try {
    const prompt = [
      'You are an exam strategy coach.',
      `Track: ${track}`,
      `Source Type: ${request.sourceType}`,
      `Prepared Source:\n${preparedSource.promptInput}`,
      'Return valid JSON object only with keys: title, summary, steps, keyNotes.',
      'steps must be array of 4-7 short actionable items.',
      'keyNotes must be array of 3-6 high-value revision points.',
    ].join('\n');

    const text = await callGemini(
      [
        { text: prompt },
        ...(preparedSource.inlineDocument
          ? [{
              inlineData: {
                mimeType: preparedSource.inlineDocument.mimeType,
                data: preparedSource.inlineDocument.data,
              },
            }]
          : []),
      ],
      apiKey
    );
    const parsed = JSON.parse(text) as {
      title?: string;
      summary?: string;
      steps?: string[];
      keyNotes?: string[];
    };

    const steps = sanitizeLines(Array.isArray(parsed.steps) ? parsed.steps : []);
    const notes = sanitizeLines(Array.isArray(parsed.keyNotes) ? parsed.keyNotes : [], 2, 6);

    if (steps.length < 3) {
      throw new Error('Plan did not include enough steps.');
    }

    return {
      title: parsed.title?.trim() || `${track} Chapter Plan`,
      summary: parsed.summary?.trim() || 'AI-generated plan ready for execution.',
      steps,
      keyNotes: notes,
      source: 'ai',
    };
  } catch {
    return buildFallbackPlan({
      ...request,
      sourceInput: preparedSource.fallbackInput || cleanInput,
    });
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

  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return fallbackDoubtAnswer(request);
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

    const text = await callGemini([{ text: prompt }], apiKey);
    const parsed = JSON.parse(text) as { answer?: string; keyPoints?: string[] };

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
