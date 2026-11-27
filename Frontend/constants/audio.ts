export type SoundSlot = 'timer' | 'alarm';

export interface SoundPreset {
  id: string;
  name: string;
  detail: string;
  icon: string;
  uri: string;
  kind: 'calm' | 'meme' | 'boost' | 'voice';
}

export interface AudioPreference {
  presetId: string;
  customSoundUri: string;
  customLabel: string;
  boostMode: boolean;
  mathUnlockEnabled: boolean;
}

export const TIMER_SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'focus-bell',
    name: 'Focus Bell',
    detail: 'Clean completion bell',
    icon: 'notifications-outline',
    uri: 'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg',
    kind: 'calm',
  },
  {
    id: 'meme-bounce',
    name: 'Meme Bounce',
    detail: 'Playful wobble to break autopilot',
    icon: 'happy-outline',
    uri: 'https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg',
    kind: 'meme',
  },
  {
    id: 'boss-bugle',
    name: 'Boss Bugle',
    detail: 'Wake-up call for serious sprints',
    icon: 'megaphone-outline',
    uri: 'https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg',
    kind: 'boost',
  },
];

export const ALARM_SOUND_PRESETS: SoundPreset[] = [
  {
    id: 'alarm-siren',
    name: 'Siren Max',
    detail: 'Strong repeating alarm energy',
    icon: 'warning-outline',
    uri: 'https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg',
    kind: 'boost',
  },
  {
    id: 'alarm-meme',
    name: 'Meme Wake-up',
    detail: 'Funny but hard to ignore',
    icon: 'sparkles-outline',
    uri: 'https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg',
    kind: 'meme',
  },
  {
    id: 'alarm-voice',
    name: 'Calm Bell',
    detail: 'Gentler alarm for planned mornings',
    icon: 'moon-outline',
    uri: 'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg',
    kind: 'calm',
  },
];

export const DEFAULT_TIMER_AUDIO: AudioPreference = {
  presetId: TIMER_SOUND_PRESETS[0].id,
  customSoundUri: '',
  customLabel: '',
  boostMode: false,
  mathUnlockEnabled: true,
};

export const DEFAULT_ALARM_AUDIO: AudioPreference = {
  presetId: ALARM_SOUND_PRESETS[0].id,
  customSoundUri: '',
  customLabel: '',
  boostMode: true,
  mathUnlockEnabled: true,
};

export function getPresetsForSlot(slot: SoundSlot) {
  return slot === 'timer' ? TIMER_SOUND_PRESETS : ALARM_SOUND_PRESETS;
}

export function getPresetById(slot: SoundSlot, presetId: string) {
  return getPresetsForSlot(slot).find((preset) => preset.id === presetId) ?? null;
}

export function resolvePreferenceLabel(slot: SoundSlot, preference: AudioPreference) {
  if (preference.presetId === 'custom') {
    return preference.customLabel.trim() || 'Custom voice';
  }

  return getPresetById(slot, preference.presetId)?.name ?? 'Unknown sound';
}
