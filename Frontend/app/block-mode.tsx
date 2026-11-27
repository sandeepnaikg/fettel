import React, { useMemo, useState } from 'react';
import { createCompactStyles } from '@/constants/compact';
import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { brand, shadows } from '@/constants/brand';
import { useAppContext } from '../context/AppContext';
import { OnboardingBackground } from '@/components/onboarding-background';
import { EmergencyUnlockModal } from '@/components/emergency-unlock-modal';

function formatDuration(totalMinutes: number) {
  if (totalMinutes <= 0) return '0m';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export default function BlockModeScreen() {
  const { nuclearMode, setNuclearMode, blockedApps, tasks } = useAppContext();
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  const activeApps = useMemo(() => blockedApps.filter((app) => app.locked), [blockedApps]);
  const pendingTasks = useMemo(() => tasks.filter((task) => !task.isCompleted), [tasks]);
  const totalLimitMinutes = activeApps.reduce((sum, app) => sum + app.dailyLimitMinutes, 0);

  return (
    <SafeAreaView style={styles.container}>
      <OnboardingBackground />
      <View style={styles.screen}>
        <View style={styles.topBar}>
          <Pressable style={styles.headerButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={brand.colors.ink} />
          </Pressable>
          <Text style={styles.headerTitle}>Block Mode</Text>
          <View style={styles.headerButton} />
        </View>

        <View style={styles.centerContent}>
          <View style={[styles.statusPill, nuclearMode ? styles.statusPillOn : styles.statusPillOff]}>
            <Ionicons
              name={nuclearMode ? 'shield-checkmark' : 'shield-outline'}
              size={14}
              color={brand.colors.ink}
            />
            <Text style={styles.statusPillText}>
              {nuclearMode ? 'Protection enabled' : 'Protection paused'}
            </Text>
          </View>

          <Text style={styles.statusTitle}>
            {nuclearMode ? 'Focus blockers are active' : 'You are currently in open mode'}
          </Text>
          <Text style={styles.statusBody}>
            {nuclearMode
              ? 'Distracting apps stay locked while your session runs. Start Pomodoro to enter deep focus.'
              : 'Distracting apps are currently open. Turn blockers on from Apps when you want a protected session.'}
          </Text>

          <View style={styles.metricsRow}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Blocked</Text>
              <Text style={styles.metricValue}>{activeApps.length} apps</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Limits</Text>
              <Text style={styles.metricValue}>{formatDuration(totalLimitMinutes)}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Pending</Text>
              <Text style={styles.metricValue}>{pendingTasks.length} tasks</Text>
            </View>
          </View>
        </View>

        <View style={styles.actions}>
          {nuclearMode && (
            <Pressable style={styles.emergencyButton} onPress={() => setShowEmergencyModal(true)}>
              <Ionicons name="warning-outline" size={16} color="#e74c3c" />
              <Text style={styles.emergencyButtonText}>Emergency Shield Override (60s Cooldown)</Text>
            </Pressable>
          )}
          <Pressable style={styles.primaryButton} onPress={() => router.replace('/pomodoro')}>
            <Ionicons name="play" size={16} color={brand.colors.ink} />
            <Text style={styles.primaryButtonText}>Start focus in Pomodoro</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={() => router.replace('/(tabs)/apps' as Href)}>
            <Ionicons name="apps-outline" size={16} color={brand.colors.ink} />
            <Text style={styles.secondaryButtonText}>Back to apps setup</Text>
          </Pressable>
        </View>
      </View>

      <EmergencyUnlockModal
        visible={showEmergencyModal}
        recoveryCredits={1}
        onClose={() => setShowEmergencyModal(false)}
        onUnlockConfirmed={() => {
          setNuclearMode(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = createCompactStyles({
  container: {
    flex: 1,
    backgroundColor: brand.colors.canvas,
  },
  screen: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: brand.colors.ink,
    fontSize: 20,
    fontWeight: '800',
  },
  centerContent: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: brand.colors.border,
    backgroundColor: brand.colors.surface,
    padding: 20,
    ...shadows.card,
  },
  statusPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  statusPillOn: {
    backgroundColor: 'rgba(45,190,142,0.18)',
  },
  statusPillOff: {
    backgroundColor: brand.colors.surfaceSoft,
  },
  statusPillText: {
    color: brand.colors.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  statusTitle: {
    color: brand.colors.ink,
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 34,
    marginBottom: 10,
  },
  statusBody: {
    color: brand.colors.inkSoft,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 16,
  },
  metricsRow: {
    gap: 10,
  },
  metricCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: brand.colors.border,
    backgroundColor: brand.colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    color: brand.colors.inkSoft,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  metricValue: {
    color: brand.colors.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  actions: {
    gap: 10,
  },
  primaryButton: {
    borderRadius: 14,
    backgroundColor: brand.colors.primary,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    ...shadows.soft,
  },
  primaryButtonText: {
    color: brand.colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    borderRadius: 14,
    backgroundColor: brand.colors.surfaceSoft,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryButtonText: {
    color: brand.colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  emergencyButton: {
    borderRadius: 14,
    backgroundColor: '#fff5f5',
    borderWidth: 1,
    borderColor: 'rgba(231, 76, 60, 0.4)',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  emergencyButtonText: {
    color: '#c0392b',
    fontSize: 13,
    fontWeight: '700',
  },
});
