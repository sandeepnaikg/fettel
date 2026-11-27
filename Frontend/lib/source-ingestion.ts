import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system/legacy';

export type IngestionSourceType = 'youtube' | 'pdf' | 'transcript' | 'topic';

interface InlineDocumentPayload {
  mimeType: string;
  data: string;
  label: string;
}

export interface PreparedStudySource {
  normalizedInput: string;
  promptInput: string;
  fallbackInput: string;
  inlineDocument?: InlineDocumentPayload;
  warning?: string;
}

const MAX_INLINE_DOCUMENT_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_CHARACTERS = 16000;

function trimToLimit(value: string, limit = MAX_TEXT_CHARACTERS) {
  const trimmed = value.trim();
  if (trimmed.length <= limit) {
    return trimmed;
  }
  return `${trimmed.slice(0, limit - 1).trim()}…`;
}

function looksLikeHttpUrl(value: string) {
  return /^https?:\/\//i.test(value.trim());
}

function looksLikeFileUri(value: string) {
  return /^file:\/\//i.test(value.trim());
}

function looksLikePdfPath(value: string) {
  return /\.pdf($|[?#])/i.test(value.trim());
}

function fileNameFromInput(value: string) {
  const clean = value.split('?')[0]?.split('#')[0] ?? value;
  const parts = clean.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? 'document';
}

function decodeSerializedString(value: string) {
  try {
    return JSON.parse(`"${value}"`) as string;
  } catch {
    return value
      .replace(/\\n/g, '\n')
      .replace(/\\"/g, '"')
      .replace(/\\u0026/g, '&');
  }
}

async function readLocalText(uri: string) {
  return trimToLimit(await FileSystem.readAsStringAsync(uri));
}

async function readLocalBase64(uri: string) {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) {
    throw new Error('Selected file no longer exists.');
  }
  if (typeof info.size === 'number' && info.size > MAX_INLINE_DOCUMENT_BYTES) {
    throw new Error('PDF is too large to process on-device.');
  }

  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

async function fetchRemoteText(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not fetch the remote document.');
  }
  return trimToLimit(await response.text());
}

async function fetchRemoteBase64(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not fetch the PDF source.');
  }

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_INLINE_DOCUMENT_BYTES) {
    throw new Error('PDF is too large to process on-device.');
  }

  return Buffer.from(arrayBuffer).toString('base64');
}

async function extractYouTubeMetadata(url: string) {
  const encodedUrl = encodeURIComponent(url);

  const [pageResult, oEmbedResult] = await Promise.allSettled([
    fetch(url).then(async (response) => (response.ok ? response.text() : '')),
    fetch(`https://www.youtube.com/oembed?url=${encodedUrl}&format=json`).then(async (response) => {
      if (!response.ok) return null;
      return response.json() as Promise<{ title?: string; author_name?: string }>;
    }),
  ]);

  const pageHtml = pageResult.status === 'fulfilled' ? pageResult.value : '';
  const oEmbed = oEmbedResult.status === 'fulfilled' ? oEmbedResult.value : null;

  const titleMatch = pageHtml.match(/\"title\":\"((?:[^"\\]|\\.)*)\"/);
  const descriptionMatch = pageHtml.match(/\"shortDescription\":\"((?:[^"\\]|\\.)*)\"/);

  const title = decodeSerializedString(titleMatch?.[1] ?? oEmbed?.title ?? 'YouTube lesson');
  const author = oEmbed?.author_name ? decodeSerializedString(oEmbed.author_name) : '';
  const description = descriptionMatch?.[1]
    ? trimToLimit(decodeSerializedString(descriptionMatch[1]), 7000)
    : '';

  return trimToLimit([
    'YouTube source',
    `Title: ${title}`,
    author ? `Creator: ${author}` : '',
    description ? `Description:\n${description}` : 'The video metadata was fetched successfully, but the description was unavailable.',
    `Original URL: ${url}`,
  ].filter(Boolean).join('\n\n'));
}

async function prepareTranscriptLikeSource(input: string, sourceType: IngestionSourceType): Promise<PreparedStudySource> {
  if (looksLikeFileUri(input)) {
    const text = await readLocalText(input);
    return {
      normalizedInput: input,
      promptInput: text,
      fallbackInput: text,
    };
  }

  if (sourceType === 'youtube' && looksLikeHttpUrl(input)) {
    const text = await extractYouTubeMetadata(input);
    return {
      normalizedInput: input,
      promptInput: text,
      fallbackInput: text,
    };
  }

  if (looksLikeHttpUrl(input) && !looksLikePdfPath(input)) {
    const text = await fetchRemoteText(input);
    return {
      normalizedInput: input,
      promptInput: text,
      fallbackInput: text,
    };
  }

  const clean = trimToLimit(input);
  return {
    normalizedInput: clean,
    promptInput: clean,
    fallbackInput: clean,
  };
}

async function preparePdfSource(input: string): Promise<PreparedStudySource> {
  if (!looksLikeFileUri(input) && !looksLikeHttpUrl(input) && !looksLikePdfPath(input)) {
    const clean = trimToLimit(input);
    return {
      normalizedInput: clean,
      promptInput: clean,
      fallbackInput: clean,
    };
  }

  const label = fileNameFromInput(input);
  const data = looksLikeFileUri(input)
    ? await readLocalBase64(input)
    : await fetchRemoteBase64(input);

  const promptInput = [
    `Attached PDF source: ${label}`,
    'Read the document directly and build a study plan from the actual PDF content.',
  ].join('\n');

  return {
    normalizedInput: input,
    promptInput,
    fallbackInput: `PDF source: ${label}`,
    inlineDocument: {
      mimeType: 'application/pdf',
      data,
      label,
    },
  };
}

export async function prepareStudySource(sourceType: IngestionSourceType, sourceInput: string): Promise<PreparedStudySource> {
  const cleanInput = sourceInput.trim();

  if (!cleanInput) {
    return {
      normalizedInput: '',
      promptInput: '',
      fallbackInput: '',
    };
  }

  try {
    switch (sourceType) {
      case 'pdf':
        return await preparePdfSource(cleanInput);
      case 'youtube':
      case 'transcript':
        return await prepareTranscriptLikeSource(cleanInput, sourceType);
      case 'topic':
      default: {
        const clean = trimToLimit(cleanInput);
        return {
          normalizedInput: clean,
          promptInput: clean,
          fallbackInput: clean,
        };
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Source ingestion failed.';
    const clean = trimToLimit(cleanInput);
    return {
      normalizedInput: clean,
      promptInput: clean,
      fallbackInput: clean,
      warning: message,
    };
  }
}
