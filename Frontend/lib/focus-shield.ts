import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as IntentLauncher from 'expo-intent-launcher';

export function getFocusShieldSystemMessage() {
  if (Platform.OS === 'android') {
    return 'For real blocking and live usage data on Android, enable Usage Access and review your system focus settings after this action.';
  }

  return 'For real blocking on iPhone, pair Sage Mode with Screen Time and Focus in Settings. Full iOS app control still requires Apple\'s Family Controls entitlement in a custom native build.';
}

export async function openFocusShieldSystemSettings() {
  if (Platform.OS === 'android') {
    try {
      await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.USAGE_ACCESS_SETTINGS);
      return;
    } catch {
      // Fall through to generic settings.
    }
  }

  await Linking.openSettings();
}
