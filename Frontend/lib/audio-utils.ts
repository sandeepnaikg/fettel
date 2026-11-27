export type PlaybackSound = {
  unloadAsync: () => Promise<unknown>;
  playAsync: () => Promise<unknown>;
  pauseAsync: () => Promise<unknown>;
  stopAsync?: () => Promise<unknown>;
  replayAsync?: () => Promise<unknown>;
};

export function isValidAudioUrl(value: string) {
  return /^https?:\/\/.+/i.test(value.trim());
}

export async function loadExpoAv() {
  try {
    return await import('expo-av');
  } catch {
    return null;
  }
}

export async function configureAudioPlayback(options?: { allowsRecording?: boolean; shouldDuckAndroid?: boolean }) {
  const av = await loadExpoAv();
  if (!av?.Audio) return null;

  await av.Audio.setAudioModeAsync({
    playsInSilentModeIOS: true,
    shouldDuckAndroid: options?.shouldDuckAndroid ?? false,
    allowsRecordingIOS: options?.allowsRecording ?? false,
    staysActiveInBackground: false,
  });

  return av;
}

export function buildMathChallenge() {
  const left = Math.floor(Math.random() * 8) + 2;
  const right = Math.floor(Math.random() * 9) + 1;
  return {
    prompt: `${left} + ${right}`,
    answer: String(left + right),
  };
}
