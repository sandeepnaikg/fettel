import { LEARNING_TRACKS, type LearningTrackId } from '@/constants/learning';
import { detectCrisisSignal, sanitizeAIGeneratedText } from '@/lib/ai-guardrails';

export type BreakdownSource = 'ai' | 'fallback';

export interface BreakdownRequest {
  task: string;
  durationMinutes?: number;
  trackId?: LearningTrackId;
  objective?: string;
  maxSteps?: number;
}

export interface BreakdownResult {
  steps: string[];
  source: BreakdownSource;
  note: string;
  model: string;
}

const DEFAULT_MODEL = 'gemini-2.5-flash';

function sanitizeSteps(steps: string[], maxSteps = 6): string[] {
  const cleaned = steps
    .map((step) => step.replace(/^[-*\d.\s]+/, '').trim())
    .map((step) => sanitizeAIGeneratedText(step))
    .filter(Boolean)
    .map((step) => (step.length > 140 ? `${step.slice(0, 137).trim()}...` : step));

  return cleaned.slice(0, Math.max(3, Math.min(maxSteps, 8)));
}

function parseModelResponseToSteps(rawText: string): string[] {
  const text = rawText.trim();
  if (!text) return [];

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return sanitizeSteps(parsed.map((item) => String(item)));
    }
  } catch {
    // Continue with extraction heuristics.
  }

  const arrayMatch = text.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try {
      const parsed = JSON.parse(arrayMatch[0]);
      if (Array.isArray(parsed)) {
        return sanitizeSteps(parsed.map((item) => String(item)));
      }
    } catch {
      // Continue with line-based fallback.
    }
  }

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
    .filter(Boolean);

  return sanitizeSteps(lines);
}

function inferTrackLabel(trackId?: LearningTrackId): string {
  if (!trackId) return 'General';
  const found = LEARNING_TRACKS.find((track) => track.id === trackId);
  return found?.label ?? 'General';
}

function buildFallbackSteps(request: BreakdownRequest): string[] {
  const task = request.task.trim();
  const trackLabel = inferTrackLabel(request.trackId);
  const duration = request.durationMinutes ?? 30;
  const sprint = duration >= 60 ? 'deep sprint' : duration >= 35 ? 'focus sprint' : 'quick sprint';
  const normalized = task.toLowerCase();

  if (/lecture|video|watch|class/.test(normalized)) {
    return sanitizeSteps([
      `Watch the first 20 minutes of the ${trackLabel} lecture and mark key terms.`,
      'Write 5 concise notes in your own words from the lecture.',
      `Run one ${sprint} to solve related practice questions.`,
      'Review errors and create a short revision checklist for tomorrow.',
    ], request.maxSteps);
  }

  if (/notes|revision|revise|summary/.test(normalized)) {
    return sanitizeSteps([
      `Collect chapter highlights relevant to ${trackLabel}.`,
      'Convert them into one-page bullet notes and formula cues.',
      `Use one ${sprint} to self-test recall without looking at notes.`,
      'Mark weak areas and schedule a follow-up practice block.',
    ], request.maxSteps);
  }

  if (/mock|test|mcq|pyq|question|practice/.test(normalized)) {
    return sanitizeSteps([
      'Start with a timed set and track accuracy per section.',
      'Tag each wrong answer by reason: concept, calculation, or haste.',
      `Use one ${sprint} to retry only the weak question types.`,
      'Capture top three mistakes and add prevention rules to notes.',
    ], request.maxSteps);
  }

  return sanitizeSteps([
    `Define a clear target output for this ${trackLabel} task.`,
    `Start with one ${sprint} on the highest-impact subsection.`,
    'Create short notes from what you completed.',
    'Finish with a quick self-check and schedule the next action.',
  ], request.maxSteps);
}

async function fetchGeminiBreakdown(request: BreakdownRequest, apiKey: string): Promise<string[]> {
  const trackLabel = inferTrackLabel(request.trackId);
  const prompt = [
    'You are a precise study execution coach for students.',
    `Track: ${trackLabel}.`,
    `Task: ${request.task.trim()}.`,
    `Session duration: ${request.durationMinutes ?? 30} minutes.`,
    request.objective ? `Goal context: ${request.objective}` : '',
    `Return ONLY a valid JSON array of ${request.maxSteps ?? 4} to ${request.maxSteps ?? 6} short actionable steps.`,
    'Do not add markdown. Do not add numbering. Each step should be concise and practical.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          topP: 0.9,
          maxOutputTokens: 300,
        },
      }),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    const message = data?.error?.message ?? 'Gemini request failed';
    throw new Error(message);
  }

  const text = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? '').join('\n') ?? '';
  const steps = parseModelResponseToSteps(text);

  if (steps.length < 3) {
    throw new Error('Model response did not include enough actionable steps.');
  }

  return sanitizeSteps(steps, request.maxSteps);
}

export async function generateAIBreakdown(request: BreakdownRequest): Promise<BreakdownResult> {
  const task = request.task.trim();
  if (!task) {
    return {
      steps: [],
      source: 'fallback',
      note: 'No task title provided for AI breakdown.',
      model: DEFAULT_MODEL,
    };
  }

  // Intercept crisis signals with grounding steps rather than productivity pressure
  if (detectCrisisSignal(task)) {
    return {
      steps: [
        'Pause and take 3 slow grounding breaths.',
        'Step away from all screens and drink a glass of water.',
        'Reach out to someone you trust or call Tele-MANAS (14416) / 988.',
        'Remember: your wellbeing is far more important than any task.',
      ],
      source: 'fallback',
      note: 'Supportive grounding protocol activated.',
      model: DEFAULT_MODEL,
    };
  }

  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      steps: buildFallbackSteps(request),
      source: 'fallback',
      note: 'AI key missing, using local smart fallback breakdown.',
      model: DEFAULT_MODEL,
    };
  }

  try {
    const steps = await fetchGeminiBreakdown(request, apiKey);
    return {
      steps,
      source: 'ai',
      note: `Generated using ${DEFAULT_MODEL}.`,
      model: DEFAULT_MODEL,
    };
  } catch {
    return {
      steps: buildFallbackSteps(request),
      source: 'fallback',
      note: 'AI temporarily unavailable, switched to reliable fallback breakdown.',
      model: DEFAULT_MODEL,
    };
  }
}
