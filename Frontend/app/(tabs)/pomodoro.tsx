import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createCompactStyles } from '@/constants/compact';
import { View, Text, ScrollView, Pressable, Switch, TextInput, Alert, Modal, Platform, Linking, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';

import { workspaceColors as colors, workspaceContent, workspaceGradients, workspaceHeading, workspaceShadows as shadows } from '@/constants/workspace-theme';
import {
  ALARM_SOUND_PRESETS,
  TIMER_SOUND_PRESETS,
  resolvePreferenceLabel,
  type SoundSlot,
} from '@/constants/audio';
import { WorkspaceBackdrop } from '@/components/workspace-appearance';
import { WorkspaceHeaderActions } from '@/components/workspace-header-actions';
import { SessionRatingModal } from '@/components/session-rating-modal';
import { useAppContext } from '../../context/AppContext';
import { useMarketContext } from '../../context/MarketContext';
import { buildMathChallenge, configureAudioPlayback, isValidAudioUrl, loadExpoAv, type PlaybackSound } from '@/lib/audio-utils';

const MODES = {
  focus: { label: 'Focus', minutes: 25, icon: 'sparkles-outline' },
  short: { label: 'Short break', minutes: 5, icon: 'cafe-outline' },
  long: { label: 'Long break', minutes: 15, icon: 'moon-outline' },
} as const;

const MUSIC_PRESETS = [
  {
    id: 'm1',
    name: 'Lo-fi Window',
    detail: 'Soft loop for deep work',
    icon: 'musical-notes-outline',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 'm2',
    name: 'Rain Room',
    detail: 'Ambient rainfall texture',
    icon: 'rainy-outline',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  },
  {
    id: 'm3',
    name: 'Deep Focus',
    detail: 'Low distraction atmosphere',
    icon: 'radio-outline',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  },
  {
    id: 'm4',
    name: 'High Frequency',
    detail: 'Bright, high-energy focus layer',
    icon: 'pulse-outline',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  },
] as const;

type ModeKey = keyof typeof MODES;
type MusicPresetId = (typeof MUSIC_PRESETS)[number]['id'] | 'custom';

const RING_SIZE = Platform.OS === 'android' ? 210 : 250;
const RING_STROKE = 8;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatTimer(seconds: number) {
  const mm = Math.floor(seconds / 60);
  const ss = seconds % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export default function PomodoroTabScreen() {
  const { start, minutes, subject } = useLocalSearchParams<{ start?: string; minutes?: string; subject?: string }>();
  const [mode, setMode] = useState<ModeKey>('focus');
  const [revisionLength, setRevisionLength] = useState<number>(MODES.focus.minutes);
  const [revisionSubject, setRevisionSubject] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MODES.focus.minutes * 60);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [selectedMusicId, setSelectedMusicId] = useState<MusicPresetId>(MUSIC_PRESETS[0].id);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [pomodoroView, setPomodoroView] = useState<'timer' | 'music' | 'sounds'>('timer');
  const [expandedPanels, setExpandedPanels] = useState<{ music: boolean; sounds: boolean }>({
    music: true,
    sounds: false,
  });
  const [panelOrder, setPanelOrder] = useState<Array<'music' | 'sounds'>>(['music', 'sounds']);
  const [customMusicUrl, setCustomMusicUrl] = useState('');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicLoading, setMusicLoading] = useState(false);
  const [showMoodPopup, setShowMoodPopup] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [lastSessionDuration, setLastSessionDuration] = useState(25);
  const [pausedSeconds, setPausedSeconds] = useState(0);
  const [showChallengeModal, setShowChallengeModal] = useState(false);
  const [challengeMode, setChallengeMode] = useState<'complete' | 'stop'>('complete');
  const [challengePrompt, setChallengePrompt] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [challengeInput, setChallengeInput] = useState('');
  const [recordingSlot, setRecordingSlot] = useState<SoundSlot | null>(null);
  const [cueLoadingSlot, setCueLoadingSlot] = useState<SoundSlot | null>(null);
  const { recordSession, logMood } = useAppContext();
  const { timerAudio, alarmAudio, updateTimerAudio, updateAlarmAudio } = useMarketContext();

  const soundRef = useRef<PlaybackSound | null>(null);
  const cueSoundRef = useRef<PlaybackSound | null>(null);
  const activeTrackUrlRef = useRef<string | null>(null);
  const recordingRef = useRef<any>(null);
  const deadline = useRef<number | null>(null);
  const handledStart = useRef<string | undefined>(undefined);

  const modeMinutes = mode === 'focus' ? revisionLength : MODES[mode].minutes;
  const totalSeconds = modeMinutes * 60;
  const progressRatio = useMemo(() => {
    if (totalSeconds <= 0) return 0;
    return (totalSeconds - secondsLeft) / totalSeconds;
  }, [secondsLeft, totalSeconds]);

  const resolveCueUrl = (slot: SoundSlot) => {
    const preference = slot === 'timer' ? timerAudio : alarmAudio;
    if (preference.presetId === 'custom') {
      return preference.customSoundUri.trim();
    }
    const presets = slot === 'timer' ? TIMER_SOUND_PRESETS : ALARM_SOUND_PRESETS;
    return presets.find((preset) => preset.id === preference.presetId)?.uri ?? '';
  };

  const stopCue = async () => {
    if (!cueSoundRef.current) return;
    const current = cueSoundRef.current;
    cueSoundRef.current = null;
    await current.unloadAsync();
  };

  const playCue = async (slot: SoundSlot, options?: { preview?: boolean; loop?: boolean }) => {
    const preference = slot === 'timer' ? timerAudio : alarmAudio;
    const uri = resolveCueUrl(slot);

    if (!uri || (!uri.startsWith('file://') && !isValidAudioUrl(uri))) {
      Alert.alert('Audio not ready', `Add a valid ${slot} sound before previewing it.`);
      return;
    }

    const av = await configureAudioPlayback({ shouldDuckAndroid: false });
    if (!av?.Audio) {
      Alert.alert(
        'Audio module not loaded',
        'Restart Metro with cache clear (`npx expo start -c`) and reopen the app.'
      );
      return;
    }

    try {
      setCueLoadingSlot(slot);
      await stopCue();
      const { sound } = await av.Audio.Sound.createAsync(
        { uri },
        {
          shouldPlay: true,
          isLooping: options?.loop ?? preference.boostMode,
          volume: preference.boostMode ? 1 : 0.86,
        }
      );
      cueSoundRef.current = sound;

      if (preference.boostMode) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }
    } catch {
      Alert.alert('Unable to play sound', 'Try another preset, link, or recording.');
    } finally {
      setCueLoadingSlot(null);
    }
  };

  const openMathGate = (gateMode: 'complete' | 'stop') => {
    const challenge = buildMathChallenge();
    setChallengeMode(gateMode);
    setChallengePrompt(challenge.prompt);
    setChallengeAnswer(challenge.answer);
    setChallengeInput('');
    setShowChallengeModal(true);
  };

  useEffect(() => {
    if (!start || handledStart.current === start) return;
    const timer = setTimeout(() => {
      const requested = Number(minutes);
      const length = Number.isFinite(requested) && requested > 0 ? Math.min(240, Math.ceil(requested)) : 10;
      handledStart.current = start;
      setRevisionLength(length);
      setRevisionSubject(subject?.trim() ?? '');
      deadline.current = Date.now() + length * 60_000;
      setMode('focus');
      setSecondsLeft(length * 60);
      setPomodoroView('timer');
      setIsRunning(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, [start, minutes, subject]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      if (deadline.current === null) return;
      const remaining = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining) return;

      deadline.current = null;
      setIsRunning(false);
      setCompletedRounds((count) => count + 1);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (mode === 'focus') {
        recordSession(modeMinutes);
        setLastSessionDuration(modeMinutes);
      }
      void playCue('timer', { loop: timerAudio.boostMode }).catch(() => {});
      if (timerAudio.mathUnlockEnabled) openMathGate('complete');
      else setShowMoodPopup(true);
    }, 250);

    return () => clearInterval(timer);
  }, [isRunning, mode, modeMinutes, recordSession, timerAudio.boostMode, timerAudio.mathUnlockEnabled]);

  // 5-minute gentle pause rule: offer guilt-free conclusion or resume
  useEffect(() => {
    let pauseInterval: ReturnType<typeof setInterval> | null = null;
    if (!isRunning && secondsLeft > 0 && secondsLeft < totalSeconds) {
      pauseInterval = setInterval(() => {
        setPausedSeconds((p) => {
          const next = p + 1;
          if (next === 300) {
            Alert.alert(
              'Mindful Pause Check 🧘',
              'You have been paused for 5 minutes. Would you like to resume your focus sprint or conclude without guilt or penalty?',
              [
                {
                  text: 'Conclude Session',
                  style: 'destructive',
                  onPress: () => {
                    setSecondsLeft(totalSeconds);
                    setPausedSeconds(0);
                  },
                },
                {
                  text: 'Resume Sprint',
                  style: 'default',
                  onPress: () => {
                    deadline.current = Date.now() + secondsLeft * 1000;
                    setIsRunning(true);
                    setPausedSeconds(0);
                  },
                },
              ]
            );
          }
          return next;
        });
      }, 1000);
    } else {
      setPausedSeconds(0);
    }
    return () => {
      if (pauseInterval) clearInterval(pauseInterval);
    };
  }, [isRunning, secondsLeft, totalSeconds, mode]);

  const handleOpenDND = () => {
    if (Platform.OS === 'android') {
      (Linking as any).sendIntent?.('android.settings.ZEN_MODE_SETTINGS')?.catch?.(() => {
        Linking.openSettings().catch(() => {});
      });
    } else {
      Linking.openSettings().catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
      if (cueSoundRef.current) {
        cueSoundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  const stopMusic = async () => {
    if (!soundRef.current) return;
    const current = soundRef.current;
    soundRef.current = null;
    activeTrackUrlRef.current = null;
    setIsMusicPlaying(false);
    await current.unloadAsync();
  };

  const handleChallengeResolve = () => {
    if (challengeInput.trim() !== challengeAnswer.trim()) {
      Alert.alert('Not yet', 'Solve the math problem correctly to dismiss the timer.');
      return;
    }

    if (challengeMode === 'stop') {
      setIsRunning(false);
      setSecondsLeft(totalSeconds);
    } else {
      setShowMoodPopup(true);
    }

    stopCue().catch(() => {});
    setShowChallengeModal(false);
    setChallengeInput('');
  };

  const resolveTrackUrl = () => {
    if (selectedMusicId === 'custom') {
      return customMusicUrl.trim();
    }
    return MUSIC_PRESETS.find((preset) => preset.id === selectedMusicId)?.uri ?? '';
  };

  const playMusic = async (options?: { ignoreEnabled?: boolean; trackUrlOverride?: string }) => {
    if (!options?.ignoreEnabled && !musicEnabled) return;
    const trackUrl = options?.trackUrlOverride ?? resolveTrackUrl();
    if (!trackUrl || !isValidAudioUrl(trackUrl)) {
      Alert.alert('Invalid audio link', 'Add a valid HTTPS audio URL to play custom music.');
      return;
    }
    const av = await loadExpoAv();
    if (!av?.Audio) {
      Alert.alert(
        'Audio module not loaded',
        'Restart Metro with cache clear (`npx expo start -c`) and reopen the app.'
      );
      return;
    }

    try {
      setMusicLoading(true);
      await av.Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
      });

      if (soundRef.current && activeTrackUrlRef.current === trackUrl) {
        await soundRef.current.playAsync();
        setIsMusicPlaying(true);
        return;
      }

      await stopMusic();
      const { sound } = await av.Audio.Sound.createAsync(
        { uri: trackUrl },
        { shouldPlay: true, isLooping: true, volume: 0.88 }
      );
      soundRef.current = sound;
      activeTrackUrlRef.current = trackUrl;
      setIsMusicPlaying(true);
    } catch {
      Alert.alert('Unable to play track', 'Please check the music URL or try another track.');
      setIsMusicPlaying(false);
    } finally {
      setMusicLoading(false);
    }
  };

  useEffect(() => {
    if (!musicEnabled) {
      stopMusic().catch(() => {});
    }
  }, [musicEnabled]);

  const handleMusicEnabledChange = (nextEnabled: boolean) => {
    setMusicEnabled(nextEnabled);
    if (!nextEnabled) {
      stopMusic().catch(() => {});
      return;
    }
    if (isRunning || isMusicPlaying) {
      playMusic({ ignoreEnabled: true }).catch(() => {});
    }
  };

  const handleMusicPresetSelect = (presetId: MusicPresetId) => {
    setSelectedMusicId(presetId);
    if (!musicEnabled || !isMusicPlaying || presetId === 'custom') return;
    const preset = MUSIC_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    playMusic({ trackUrlOverride: preset.uri }).catch(() => {});
  };

  const handleAudioPresetSelect = (slot: SoundSlot, presetId: string) => {
    const updater = slot === 'timer' ? updateTimerAudio : updateAlarmAudio;
    updater({ presetId });
  };

  const handleAudioCustomUrlChange = (slot: SoundSlot, value: string) => {
    const updater = slot === 'timer' ? updateTimerAudio : updateAlarmAudio;
    updater({
      presetId: 'custom',
      customSoundUri: value,
      customLabel: `${slot === 'timer' ? 'Timer' : 'Alarm'} custom URL`,
    });
  };

  const handleAudioToggle = (slot: SoundSlot, field: 'boostMode' | 'mathUnlockEnabled', value: boolean) => {
    const updater = slot === 'timer' ? updateTimerAudio : updateAlarmAudio;
    updater({ [field]: value } as Partial<typeof timerAudio>);
  };

  const handleRecordingToggle = async (slot: SoundSlot) => {
    const av = await loadExpoAv();
    if (!av?.Audio?.Recording) {
      Alert.alert(
        'Recording unavailable',
        'Restart Metro with cache clear (`npx expo start -c`) and reopen the app.'
      );
      return;
    }

    if (recordingSlot === slot && recordingRef.current) {
      try {
        const currentRecording = recordingRef.current;
        await currentRecording.stopAndUnloadAsync();
        const uri = currentRecording.getURI() ?? '';
        recordingRef.current = null;
        setRecordingSlot(null);
        await configureAudioPlayback({ allowsRecording: false, shouldDuckAndroid: false });

        if (uri) {
          const updater = slot === 'timer' ? updateTimerAudio : updateAlarmAudio;
          updater({
            presetId: 'custom',
            customSoundUri: uri,
            customLabel: `${slot === 'timer' ? 'Timer' : 'Alarm'} voice recording`,
          });
          Alert.alert('Voice saved', `${slot === 'timer' ? 'Timer' : 'Alarm'} audio was updated.`);
        }
      } catch {
        Alert.alert('Recording failed', 'Please try recording again.');
      }
      return;
    }

    try {
      const permission = await av.Audio.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Microphone access is required to record custom audio.');
        return;
      }

      await configureAudioPlayback({ allowsRecording: true, shouldDuckAndroid: false });
      const { recording } = await av.Audio.Recording.createAsync(av.Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = recording;
      setRecordingSlot(slot);
    } catch {
      Alert.alert('Recording unavailable', 'Could not start recording right now.');
    }
  };

  const handleModeChange = (nextMode: ModeKey) => {
    deadline.current = null;
    setMode(nextMode);
    setIsRunning(false);
    setSecondsLeft((nextMode === 'focus' ? revisionLength : MODES[nextMode].minutes) * 60);
  };

  const handleReset = () => {
    if (isRunning && timerAudio.mathUnlockEnabled) {
      openMathGate('stop');
      return;
    }
    deadline.current = null;
    setIsRunning(false);
    setSecondsLeft(totalSeconds);
  };

  const handleTimerToggle = () => {
    if (isRunning) {
      deadline.current = null;
      setIsRunning(false);
      return;
    }
    const seconds = secondsLeft || totalSeconds;
    deadline.current = Date.now() + seconds * 1000;
    setSecondsLeft(seconds);
    setIsRunning(true);
    if (musicEnabled && !isMusicPlaying) void playMusic().catch(() => {});
  };

  const ringStrokeDashoffset = RING_CIRCUMFERENCE * (1 - Math.min(Math.max(progressRatio, 0), 1));
  const selectedMusic =
    selectedMusicId === 'custom'
      ? { name: customMusicUrl.trim() ? 'Custom track' : 'Custom track (not set)' }
      : (MUSIC_PRESETS.find((preset) => preset.id === selectedMusicId) ?? MUSIC_PRESETS[0]);

  const openAudioPanel = (panel: 'music' | 'sounds') => {
    setPanelOrder((prev) => [panel, ...prev.filter((item) => item !== panel)]);
    setExpandedPanels((prev) => ({
      ...prev,
      [panel]: true,
    }));
  };

  const toggleAudioPanel = (panel: 'music' | 'sounds') => {
    setPanelOrder((prev) => [panel, ...prev.filter((item) => item !== panel)]);
    setExpandedPanels((prev) => ({
      ...prev,
      [panel]: !prev[panel],
    }));
  };

  const handlePomodoroViewChange = (nextView: 'timer' | 'music' | 'sounds') => {
    setPomodoroView(nextView);
    if (nextView === 'music') {
      setPanelOrder((prev) => ['music', ...prev.filter((item) => item !== 'music')]);
      setExpandedPanels((prev) => ({ ...prev, music: true }));
    } else if (nextView === 'sounds') {
      setPanelOrder((prev) => ['sounds', ...prev.filter((item) => item !== 'sounds')]);
      setExpandedPanels((prev) => ({ ...prev, sounds: true }));
    }
  };
  const timerSoundLabel = resolvePreferenceLabel('timer', timerAudio);
  const alarmSoundLabel = resolvePreferenceLabel('alarm', alarmAudio);
  const musicConfigurationContent = (
    <>
      <View style={styles.musicHeader}>
        <View>
          <Text style={styles.musicTitle}>Custom music</Text>
          <Text style={styles.musicSubtitle}>Pick a preset or use your own audio URL.</Text>
        </View>
        <Switch
          trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
          thumbColor={colors.ink}
          value={musicEnabled}
          onValueChange={handleMusicEnabledChange}
        />
      </View>

      {MUSIC_PRESETS.map((preset) => {
        const isSelected = preset.id === selectedMusicId;
        return (
          <Pressable
            key={preset.id}
            style={[styles.musicOption, isSelected && styles.musicOptionSelected]}
            onPress={() => handleMusicPresetSelect(preset.id)}>
            <View style={styles.musicOptionLeft}>
              <View style={[styles.musicIconWrap, isSelected && styles.musicIconWrapSelected]}>
                <Ionicons
                  name={preset.icon as React.ComponentProps<typeof Ionicons>['name']}
                  size={16}
                  color={isSelected ? colors.primary : colors.inkSoft}
                />
              </View>
              <View style={styles.musicCopy}>
                <Text style={styles.musicOptionTitle}>{preset.name}</Text>
                <Text style={styles.musicOptionDetail}>{preset.detail}</Text>
              </View>
            </View>
            <Ionicons
              name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
              size={20}
              color={isSelected ? colors.primary : colors.border}
            />
          </Pressable>
        );
      })}

      <Pressable
        style={[styles.musicOption, selectedMusicId === 'custom' && styles.musicOptionSelected]}
        onPress={() => handleMusicPresetSelect('custom')}>
        <View style={styles.musicOptionLeft}>
          <View style={[styles.musicIconWrap, selectedMusicId === 'custom' && styles.musicIconWrapSelected]}>
            <Ionicons
              name="link-outline"
              size={16}
              color={selectedMusicId === 'custom' ? colors.primary : colors.inkSoft}
            />
          </View>
          <View style={styles.musicCopy}>
            <Text style={styles.musicOptionTitle}>Custom URL</Text>
            <Text style={styles.musicOptionDetail}>Paste any public audio link and play it.</Text>
          </View>
        </View>
        <Ionicons
          name={selectedMusicId === 'custom' ? 'checkmark-circle' : 'ellipse-outline'}
          size={20}
          color={selectedMusicId === 'custom' ? colors.primary : colors.border}
        />
      </Pressable>

      <TextInput
        style={styles.customInput}
        value={customMusicUrl}
        onChangeText={setCustomMusicUrl}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="https://example.com/your-track.mp3"
        placeholderTextColor={colors.inkSoft}
      />

      <View style={styles.musicControlRow}>
        <Pressable
          style={styles.musicControlButton}
          onPress={() => playMusic().catch(() => {})}>
          <Ionicons name="play-circle-outline" size={18} color={colors.ink} />
          <Text style={styles.musicControlText}>{musicLoading ? 'Loading...' : 'Start music'}</Text>
        </Pressable>
        <Pressable
          style={styles.musicControlButton}
          onPress={() => stopMusic().catch(() => {})}>
          <Ionicons name="stop-circle-outline" size={18} color={colors.ink} />
          <Text style={styles.musicControlText}>Stop music</Text>
        </Pressable>
      </View>

      <View style={styles.nowPlaying}>
        <Ionicons name="volume-medium-outline" size={16} color={colors.primary} />
        <Text style={styles.nowPlayingText}>
          {!musicEnabled
            ? 'Music is turned off'
            : isMusicPlaying
              ? `Now playing: ${selectedMusic.name}`
              : `Selected: ${selectedMusic.name}`}
        </Text>
      </View>
    </>
  );

  const soundStudioConfigurationContent = (
    <>
      <View style={styles.soundStudioHeader}>
        <View>
          <Text style={styles.soundStudioTitle}>Timer and alarm audio studio</Text>
          <Text style={styles.soundStudioSubtitle}>Add presets, custom URLs, or record your own voice for both timer and alarm moments.</Text>
        </View>
      </View>

      <View style={styles.soundSection}>
        <View style={styles.soundSectionHeader}>
          <View>
            <Text style={styles.soundSectionTitle}>Timer finish sound</Text>
            <Text style={styles.soundSectionSub}>{timerSoundLabel}</Text>
          </View>
          <Pressable
            style={styles.soundPreviewButton}
            onPress={() => playCue('timer', { preview: true, loop: timerAudio.boostMode })}>
            <Ionicons name="play-outline" size={16} color={colors.ink} />
            <Text style={styles.soundPreviewButtonText}>{cueLoadingSlot === 'timer' ? 'Loading' : 'Preview'}</Text>
          </Pressable>
        </View>

        <View style={styles.soundPresetList}>
          {TIMER_SOUND_PRESETS.map((preset) => {
            const active = timerAudio.presetId === preset.id;
            return (
              <Pressable
                key={preset.id}
                style={[styles.soundPresetCard, active && styles.soundPresetCardActive]}
                onPress={() => handleAudioPresetSelect('timer', preset.id)}>
                <Ionicons
                  name={preset.icon as React.ComponentProps<typeof Ionicons>['name']}
                  size={18}
                  color={active ? colors.primary : colors.inkSoft}
                />
                <View style={styles.soundPresetCopy}>
                  <Text style={styles.soundPresetTitle}>{preset.name}</Text>
                  <Text style={styles.soundPresetDetail}>{preset.detail}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.customInput}
          value={timerAudio.customSoundUri}
          onChangeText={(value) => handleAudioCustomUrlChange('timer', value)}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Paste custom timer audio URL or keep your recording"
          placeholderTextColor={colors.inkSoft}
        />
        <View style={styles.soundActionRow}>
          <Pressable style={styles.musicControlButton} onPress={() => handleRecordingToggle('timer')}>
            <Ionicons name={recordingSlot === 'timer' ? 'stop-circle-outline' : 'mic-outline'} size={18} color={colors.ink} />
            <Text style={styles.musicControlText}>{recordingSlot === 'timer' ? 'Stop recording' : 'Record voice'}</Text>
          </Pressable>
          <Pressable style={styles.musicControlButton} onPress={() => stopCue().catch(() => {})}>
            <Ionicons name="stop-circle-outline" size={18} color={colors.ink} />
            <Text style={styles.musicControlText}>Stop preview</Text>
          </Pressable>
        </View>
        <View style={styles.soundToggleRow}>
          <View style={styles.soundToggleCopy}>
            <Text style={styles.soundToggleTitle}>Boost mode</Text>
            <Text style={styles.soundToggleText}>Max in-app volume, silent-mode bypass, and stronger feedback.</Text>
          </View>
          <Switch
            trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
            thumbColor={colors.ink}
            value={timerAudio.boostMode}
            onValueChange={(value) => handleAudioToggle('timer', 'boostMode', value)}
          />
        </View>
        <View style={styles.soundToggleRow}>
          <View style={styles.soundToggleCopy}>
            <Text style={styles.soundToggleTitle}>Math unlock</Text>
            <Text style={styles.soundToggleText}>Solve a quick problem before stopping the finished timer.</Text>
          </View>
          <Switch
            trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
            thumbColor={colors.ink}
            value={timerAudio.mathUnlockEnabled}
            onValueChange={(value) => handleAudioToggle('timer', 'mathUnlockEnabled', value)}
          />
        </View>
      </View>

      <View style={styles.soundSection}>
        <View style={styles.soundSectionHeader}>
          <View>
            <Text style={styles.soundSectionTitle}>Alarm sound</Text>
            <Text style={styles.soundSectionSub}>{alarmSoundLabel}</Text>
          </View>
          <Pressable
            style={styles.soundPreviewButton}
            onPress={() => playCue('alarm', { preview: true, loop: alarmAudio.boostMode })}>
            <Ionicons name="alarm-outline" size={16} color={colors.ink} />
            <Text style={styles.soundPreviewButtonText}>{cueLoadingSlot === 'alarm' ? 'Loading' : 'Preview'}</Text>
          </Pressable>
        </View>

        <View style={styles.soundPresetList}>
          {ALARM_SOUND_PRESETS.map((preset) => {
            const active = alarmAudio.presetId === preset.id;
            return (
              <Pressable
                key={preset.id}
                style={[styles.soundPresetCard, active && styles.soundPresetCardActive]}
                onPress={() => handleAudioPresetSelect('alarm', preset.id)}>
                <Ionicons
                  name={preset.icon as React.ComponentProps<typeof Ionicons>['name']}
                  size={18}
                  color={active ? colors.primary : colors.inkSoft}
                />
                <View style={styles.soundPresetCopy}>
                  <Text style={styles.soundPresetTitle}>{preset.name}</Text>
                  <Text style={styles.soundPresetDetail}>{preset.detail}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.customInput}
          value={alarmAudio.customSoundUri}
          onChangeText={(value) => handleAudioCustomUrlChange('alarm', value)}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Paste custom alarm audio URL or keep your recording"
          placeholderTextColor={colors.inkSoft}
        />
        <View style={styles.soundActionRow}>
          <Pressable style={styles.musicControlButton} onPress={() => handleRecordingToggle('alarm')}>
            <Ionicons name={recordingSlot === 'alarm' ? 'stop-circle-outline' : 'mic-outline'} size={18} color={colors.ink} />
            <Text style={styles.musicControlText}>{recordingSlot === 'alarm' ? 'Stop recording' : 'Record voice'}</Text>
          </Pressable>
          <Pressable style={styles.musicControlButton} onPress={() => stopCue().catch(() => {})}>
            <Ionicons name="stop-circle-outline" size={18} color={colors.ink} />
            <Text style={styles.musicControlText}>Stop preview</Text>
          </Pressable>
        </View>
        <View style={styles.soundToggleRow}>
          <View style={styles.soundToggleCopy}>
            <Text style={styles.soundToggleTitle}>Boost mode</Text>
            <Text style={styles.soundToggleText}>Best effort loud playback, looping, and silent-mode support where the OS allows it.</Text>
          </View>
          <Switch
            trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
            thumbColor={colors.ink}
            value={alarmAudio.boostMode}
            onValueChange={(value) => handleAudioToggle('alarm', 'boostMode', value)}
          />
        </View>
        <View style={styles.soundToggleRow}>
          <View style={styles.soundToggleCopy}>
            <Text style={styles.soundToggleTitle}>Math unlock</Text>
            <Text style={styles.soundToggleText}>Reuse the same stop friction for alarms and mission wake-ups.</Text>
          </View>
          <Switch
            trackColor={{ false: colors.surfaceSoft, true: colors.primary }}
            thumbColor={colors.ink}
            value={alarmAudio.mathUnlockEnabled}
            onValueChange={(value) => handleAudioToggle('alarm', 'mathUnlockEnabled', value)}
          />
        </View>
      </View>
    </>
  );

  const renderAudioDropdownCard = ({
    panel,
    title,
    subtitle,
    icon,
    expanded,
    content,
  }: {
    panel: 'music' | 'sounds';
    title: string;
    subtitle: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    expanded: boolean;
    content: React.ReactNode;
  }) => (
    <View
      style={[
        styles.audioDropdownCard,
        panel === 'music' ? styles.musicCard : styles.soundStudioCard,
      ]}>
      <Pressable style={styles.audioDropdownHeader} onPress={() => toggleAudioPanel(panel)}>
        <View style={styles.audioDropdownHeaderLeft}>
          <View style={styles.audioDropdownIconWrap}>
            <Ionicons name={icon} size={18} color={colors.primary} />
          </View>
          <View style={styles.audioDropdownCopy}>
            <Text style={styles.audioDropdownTitle}>{title}</Text>
            <Text style={styles.audioDropdownSubtitle}>{subtitle}</Text>
          </View>
        </View>
        <View style={styles.audioDropdownActions}>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={colors.inkSoft}
          />
        </View>
      </Pressable>
      {expanded && <View style={styles.audioDropdownBody}>{content}</View>}
    </View>
  );

  const audioPanelCards = panelOrder.map((panel) => {
    if (panel === 'music') {
      const musicSummary = !musicEnabled
        ? 'Music is off'
        : isMusicPlaying
          ? `Now playing: ${selectedMusic.name}`
          : `Selected: ${selectedMusic.name}`;

      return (
        <React.Fragment key="music-panel">
          {renderAudioDropdownCard({
            panel: 'music',
            title: 'Music controls',
            subtitle: musicSummary,
            icon: 'musical-notes-outline',
            expanded: expandedPanels.music,
            content: musicConfigurationContent,
          })}
        </React.Fragment>
      );
    }

    return (
      <React.Fragment key="sounds-panel">
        {renderAudioDropdownCard({
          panel: 'sounds',
          title: 'Timer sounds',
          subtitle: `Timer: ${timerSoundLabel} • Alarm: ${alarmSoundLabel}`,
          icon: 'notifications-outline',
          expanded: expandedPanels.sounds,
          content: soundStudioConfigurationContent,
        })}
      </React.Fragment>
    );
  });

  return (
    <SafeAreaView style={styles.container}>
      <WorkspaceBackdrop />

      {showChallengeModal && (
        <Modal transparent animationType="fade">
          <View style={styles.moodOverlay}>
            <View style={styles.challengeCard}>
              <Text style={styles.challengeTitle}>
                {challengeMode === 'complete' ? 'Solve to stop the timer sound' : 'Solve to stop the session'}
              </Text>
              <Text style={styles.challengeSubtitle}>
                Small friction keeps the stop button intentional and prevents instant escape loops.
              </Text>
              <View style={styles.challengePromptWrap}>
                <Text style={styles.challengePrompt}>{challengePrompt}</Text>
              </View>
              <TextInput
                style={styles.challengeInput}
                value={challengeInput}
                onChangeText={setChallengeInput}
                keyboardType="number-pad"
                placeholder="Type the answer"
                placeholderTextColor={colors.inkSoft}
              />
              <View style={styles.challengeActions}>
                <Pressable style={styles.secondaryButton} onPress={handleChallengeResolve}>
                  <Ionicons name="checkmark-circle-outline" size={18} color={colors.ink} />
                  <Text style={styles.secondaryButtonText}>Unlock</Text>
                </Pressable>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => {
                    const next = buildMathChallenge();
                    setChallengePrompt(next.prompt);
                    setChallengeAnswer(next.answer);
                    setChallengeInput('');
                  }}>
                  <Ionicons name="refresh-outline" size={18} color={colors.ink} />
                  <Text style={styles.secondaryButtonText}>New math</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {showMoodPopup && (
        <Modal transparent animationType="fade">
          <View style={styles.moodOverlay}>
            <View style={styles.moodCard}>
              <Text style={styles.moodTitle}>Session complete.</Text>
              <Text style={styles.moodSubtitle}>How did that focus block make you feel?</Text>
              <View style={styles.moodRow}>
                {['😡', '😕', '😐', '🙂', '🤩'].map((mood) => (
                  <Pressable
                    key={mood}
                    style={styles.moodButton}
                    onPress={() => {
                      stopCue().catch(() => {});
                      logMood(mood);
                      setShowMoodPopup(false);
                      if (mode === 'focus') {
                        setShowRatingModal(true);
                      }
                    }}>
                    <Text style={styles.moodEmoji}>{mood}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </Modal>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <Text accessibilityRole="header" style={styles.headerTitle}>Pomodoro</Text>
              <Text style={styles.headerSubtitle}>Set a focus block or take a timed break.</Text>
            </View>
            <WorkspaceHeaderActions />
          </View>
        </View>

        <View style={styles.viewSwitchRow}>
          <Pressable
            style={[styles.viewChip, pomodoroView === 'timer' && styles.viewChipActive]}
            onPress={() => handlePomodoroViewChange('timer')}>
            <Text style={[styles.viewChipText, pomodoroView === 'timer' && styles.viewChipTextActive]}>Timer</Text>
          </Pressable>
          <Pressable
            style={[styles.viewChip, pomodoroView === 'music' && styles.viewChipActive]}
            onPress={() => handlePomodoroViewChange('music')}>
            <Text style={[styles.viewChipText, pomodoroView === 'music' && styles.viewChipTextActive]}>Music</Text>
          </Pressable>
          <Pressable
            style={[styles.viewChip, pomodoroView === 'sounds' && styles.viewChipActive]}
            onPress={() => handlePomodoroViewChange('sounds')}>
            <Text style={[styles.viewChipText, pomodoroView === 'sounds' && styles.viewChipTextActive]}>Sounds</Text>
          </Pressable>
        </View>

        <View style={styles.timerCard}>
          <LinearGradient colors={workspaceGradients.accent} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <View style={styles.modeRow}>
            {(Object.keys(MODES) as ModeKey[]).map((item) => {
              const isActive = item === mode;
              return (
                <Pressable
                  key={item}
                  style={[styles.modeChip, isActive && styles.modeChipActive]}
                  onPress={() => handleModeChange(item)}>
                  <Ionicons
                    name={MODES[item].icon as React.ComponentProps<typeof Ionicons>['name']}
                    size={14}
                    color={isActive ? colors.ink : colors.inkSoft}
                  />
                  <Text style={[styles.modeChipText, isActive && styles.modeChipTextActive]}>
                    {MODES[item].label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.ringWrap}>
            <Svg width={RING_SIZE + RING_STROKE} height={RING_SIZE + RING_STROKE}>
              <Circle
                cx={(RING_SIZE + RING_STROKE) / 2}
                cy={(RING_SIZE + RING_STROKE) / 2}
                r={RING_RADIUS}
                stroke={colors.border}
                strokeWidth={RING_STROKE}
                fill="none"
              />
              <Circle
                cx={(RING_SIZE + RING_STROKE) / 2}
                cy={(RING_SIZE + RING_STROKE) / 2}
                r={RING_RADIUS}
                stroke={colors.primary}
                strokeWidth={RING_STROKE}
                fill="none"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={ringStrokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                origin={`${(RING_SIZE + RING_STROKE) / 2}, ${(RING_SIZE + RING_STROKE) / 2}`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={styles.timerText}>{formatTimer(secondsLeft)}</Text>
              <Text numberOfLines={2} style={styles.timerLabel}>{mode === 'focus' && revisionSubject ? revisionSubject : isRunning ? 'Session running' : 'Ready to start'}</Text>
            </View>
          </View>

          <View style={styles.controlsRow}>
            <Pressable style={styles.secondaryButton} onPress={handleReset}>
              <Ionicons name="refresh" size={18} color={colors.ink} />
              <Text style={styles.secondaryButtonText}>Reset</Text>
            </Pressable>
            <Pressable style={styles.primaryButton} onPress={handleTimerToggle}>
              <Ionicons name={isRunning ? 'pause' : 'play'} size={18} color={colors.onAction} />
              <Text style={styles.primaryButtonText}>{isRunning ? 'Pause' : 'Start'}</Text>
            </Pressable>
          </View>
        </View>

        {pomodoroView === 'timer' && (
          <>
            <Pressable
              style={styles.quickMusicCard}
              onPress={() => {
                handlePomodoroViewChange('music');
                openAudioPanel('music');
              }}>
              <Ionicons name="musical-notes-outline" size={16} color={colors.primary} />
              <Text style={styles.quickMusicText}>
                {musicEnabled ? (isMusicPlaying ? `Now playing: ${selectedMusic.name}` : `Selected: ${selectedMusic.name}`) : 'Music is off'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
            </Pressable>
            <Pressable
              style={styles.quickMusicCard}
              onPress={() => {
                handlePomodoroViewChange('sounds');
                openAudioPanel('sounds');
              }}>
              <Ionicons name="notifications-outline" size={16} color={colors.primary} />
              <Text style={styles.quickMusicText}>
                Timer sound: {timerSoundLabel} • Alarm sound: {alarmSoundLabel}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
            </Pressable>
            <View style={styles.dndCard}>
              <View style={styles.dndLeft}>
                <View style={styles.dndIconWrap}>
                  <Ionicons name="moon-outline" size={16} color={colors.primary} />
                </View>
                <View style={styles.dndCopy}>
                  <Text style={styles.dndTitle}>Do Not Disturb Pairing</Text>
                  <Text style={styles.dndSubtitle}>Silence incoming notifications during focus blocks</Text>
                </View>
              </View>
              <Pressable style={styles.dndActionBtn} onPress={handleOpenDND}>
                <Text style={styles.dndActionText}>Settings</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.ink} />
              </Pressable>
            </View>
          </>
        )}

        {pomodoroView === 'music' && (
          <>{audioPanelCards}</>
        )}

        {pomodoroView === 'sounds' && (
          <>{audioPanelCards}</>
        )}

        {pomodoroView === 'timer' && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Today</Text>
          <Text style={styles.summaryValue}>{completedRounds} rounds completed</Text>
          <Text style={styles.summaryBody}>Keep this pace and your deep-work window will stack naturally.</Text>
        </View>
        )}
      </ScrollView>

      <SessionRatingModal
        visible={showRatingModal}
        durationMinutes={lastSessionDuration}
        onClose={() => setShowRatingModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = createCompactStyles({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: workspaceContent,
  header: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: { ...workspaceHeading, marginBottom: 4 },
  headerSubtitle: {
    color: colors.inkSoft,
    fontSize: 15,
    lineHeight: 22,
  },
  viewSwitchRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  viewChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  viewChipActive: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
  },
  viewChipText: {
    color: colors.inkSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  viewChipTextActive: {
    color: colors.ink,
    fontWeight: '800',
  },
  timerCard: {
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 18,
    marginBottom: 16,
    ...shadows.card,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  modeChip: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceSoft,
  },
  modeChipActive: {
    backgroundColor: colors.primarySoft,
  },
  modeChipText: {
    color: colors.inkSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  modeChipTextActive: {
    color: colors.ink,
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  timerText: {
    color: colors.ink,
    fontSize: 55,
    fontWeight: '600',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    letterSpacing: -1.5,
    marginBottom: 6,
  },
  timerLabel: {
    color: colors.inkSoft,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 0,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: colors.surfaceSoft,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  secondaryButtonText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  primaryButton: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: colors.action,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    ...shadows.soft,
  },
  primaryButtonText: {
    color: colors.onAction,
    fontSize: 14,
    fontWeight: '800',
  },
  quickMusicCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickMusicText: {
    flex: 1,
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  audioDropdownCard: {
    overflow: 'hidden',
  },
  audioDropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  audioDropdownHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  audioDropdownIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  audioDropdownCopy: {
    flex: 1,
  },
  audioDropdownTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  audioDropdownSubtitle: {
    color: colors.inkSoft,
    fontSize: 12,
    lineHeight: 18,
  },
  audioDropdownActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioDropdownBody: {
    marginTop: 14,
  },
  musicCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 16,
    marginBottom: 16,
  },
  musicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  musicTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  musicSubtitle: {
    color: colors.inkSoft,
    fontSize: 13,
  },
  musicOption: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  musicOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  musicOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  musicIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  musicIconWrapSelected: {
    backgroundColor: colors.surface,
  },
  musicCopy: {
    flex: 1,
  },
  musicOptionTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  musicOptionDetail: {
    color: colors.inkSoft,
    fontSize: 12,
  },
  customInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    color: colors.ink,
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 2,
    marginBottom: 10,
  },
  musicControlRow: {
    flexDirection: 'row',
    gap: 8,
  },
  soundStudioCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 16,
    marginBottom: 16,
    gap: 16,
  },
  soundStudioHeader: {
    marginBottom: 2,
  },
  soundStudioTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  soundStudioSubtitle: {
    color: colors.inkSoft,
    fontSize: 13,
    lineHeight: 20,
  },
  soundSection: {
    borderRadius: 18,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  soundSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  soundSectionTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  soundSectionSub: {
    color: colors.inkSoft,
    fontSize: 12,
  },
  soundPreviewButton: {
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  soundPreviewButtonText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  soundPresetList: {
    gap: 8,
    marginBottom: 10,
  },
  soundPresetCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  soundPresetCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  soundPresetCopy: {
    flex: 1,
  },
  soundPresetTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  soundPresetDetail: {
    color: colors.inkSoft,
    fontSize: 12,
  },
  soundActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  soundToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  soundToggleCopy: {
    flex: 1,
  },
  soundToggleTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  soundToggleText: {
    color: colors.inkSoft,
    fontSize: 12,
    lineHeight: 18,
  },
  musicControlButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: colors.surfaceSoft,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  musicControlText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  nowPlaying: {
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nowPlayingText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primarySoft,
    padding: 16,
  },
  summaryLabel: {
    color: colors.inkSoft,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  summaryValue: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 6,
  },
  summaryBody: {
    color: colors.inkSoft,
    fontSize: 13,
    lineHeight: 20,
  },
  moodOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  moodCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 24,
    width: '100%',
    ...shadows.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  challengeCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 24,
    width: '100%',
    ...shadows.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  challengeTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
    textAlign: 'center',
  },
  challengeSubtitle: {
    color: colors.inkSoft,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 18,
  },
  challengePromptWrap: {
    borderRadius: 18,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 18,
    marginBottom: 14,
  },
  challengePrompt: {
    color: colors.ink,
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.8,
  },
  challengeInput: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    color: colors.ink,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    textAlign: 'center',
  },
  challengeActions: {
    flexDirection: 'row',
    gap: 10,
  },
  moodTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 4,
    textAlign: 'center',
  },
  moodSubtitle: {
    color: colors.inkSoft,
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 24,
  },
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moodButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surfaceSoft,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.soft,
  },
  moodEmoji: {
    fontSize: 28,
  },
  dndCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
    ...shadows.soft,
  },
  dndLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dndIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dndCopy: {
    flex: 1,
  },
  dndTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  dndSubtitle: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 1,
  },
  dndActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: colors.surfaceSoft,
  },
  dndActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
  },
} satisfies Record<string, TextStyle | ViewStyle>);
