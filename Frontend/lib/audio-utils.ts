import type { AudioPlayer, AudioStatus } from 'expo-audio';

export function startAudioPlayback(player: AudioPlayer, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    let settled = false;

    function onStatus(status: AudioStatus) {
      if (status.error) {
        cleanup();
        reject(new Error(status.error));
      } else if (status.playing || status.didJustFinish) {
        cleanup();
        resolve();
      }
    }

    function onAbort() {
      cleanup();
      reject(signal.reason);
    }

    function cleanup() {
      if (settled) return;
      settled = true;
      subscription.remove();
      signal.removeEventListener('abort', onAbort);
    }

    const subscription = player.addListener('playbackStatusUpdate', onStatus);
    signal.addEventListener('abort', onAbort, { once: true });
    if (signal.aborted) {
      onAbort();
      return;
    }
    try {
      player.play();
      onStatus(player.currentStatus);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

export function isValidAudioUrl(value: string) {
  return /^https?:\/\/.+/i.test(value.trim());
}

export async function loadExpoAudio() {
  try {
    return await import('expo-audio');
  } catch {
    return null;
  }
}

export async function configureAudioPlayback(options?: {
  allowsRecording?: boolean;
  shouldDuckAndroid?: boolean;
}) {
  const audio = await loadExpoAudio();

  if (!audio) return null;

  await audio.setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: options?.allowsRecording ?? false,
    shouldPlayInBackground: false,
    interruptionMode: options?.shouldDuckAndroid
      ? 'duckOthers'
      : 'doNotMix',
  });

  return audio;
}

export function buildMathChallenge() {
  const left = Math.floor(Math.random() * 8) + 2;
  const right = Math.floor(Math.random() * 9) + 1;

  return {
    prompt: `${left} + ${right}`,
    answer: String(left + right),
  };
}
