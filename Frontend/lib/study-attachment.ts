import { Buffer } from 'buffer'
import { Platform } from 'react-native'
import { EncodingType, getInfoAsync, readAsStringAsync } from 'expo-file-system/legacy'

export const scheduleFileTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/csv']
export const audioFileTypes = ['audio/*', 'video/mp4']
const maxBytes = 10 * 1024 * 1024
const maxTextCharacters = 24000

export interface StudyAttachment {
  uri: string
  name: string
  mimeType?: string
  size?: number
  file?: File
}

const mimeByExtension: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', txt: 'text/plain', csv: 'text/csv',
  wav: 'audio/wav', mp3: 'audio/mp3', m4a: 'audio/m4a', aac: 'audio/aac',
  ogg: 'audio/ogg', opus: 'audio/opus', flac: 'audio/flac', webm: 'audio/webm',
}

function getMimeType(file: StudyAttachment, recording: boolean) {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const type = mimeByExtension[extension] ?? file.mimeType?.split(';')[0]
  if (recording && type === 'audio/mp4') return 'audio/m4a'
  return type
}

export async function readStudyAttachment(file: StudyAttachment, recording: boolean) {
  const browserBlob = Platform.OS === 'web' ? file.file ?? await (await fetch(file.uri)).blob() : undefined
  const mimeType = getMimeType({ ...file, mimeType: browserBlob?.type || file.mimeType }, recording)
  const supported = recording
    ? Object.values(mimeByExtension).includes(mimeType ?? '') && mimeType?.startsWith('audio/')
    : scheduleFileTypes.includes(mimeType ?? '')
  if (!mimeType || !supported) {
    throw new Error(recording ? 'Choose an MP3, M4A, WAV, OGG, AAC, FLAC or WebM recording.' : 'Choose a PDF, photo, text file or CSV schedule.')
  }

  const info = browserBlob ? undefined : await getInfoAsync(file.uri)
  const size = browserBlob?.size ?? (info?.exists ? info.size : file.size)
  if (size === 0) throw new Error('This file is empty. Choose a different file.')
  if (size !== undefined && size > maxBytes) throw new Error('Choose a file under 10 MB.')

  if (mimeType.startsWith('text/')) {
    const text = (browserBlob ? await browserBlob.text() : await readAsStringAsync(file.uri)).trim()
    if (text.length > maxTextCharacters) throw new Error('Choose a schedule with fewer than 24,000 characters.')
    return { text }
  }

  const data = browserBlob
    ? Buffer.from(await browserBlob.arrayBuffer()).toString('base64')
    : await readAsStringAsync(file.uri, { encoding: EncodingType.Base64 })
  return { attachment: { name: file.name, mimeType, data } }
}
