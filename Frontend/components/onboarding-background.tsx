import React from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export function OnboardingBackground() {
  return (
    <LinearGradient
      colors={['#6acfa8', '#95dfc0', '#baebd6', '#d9f5eb', '#eefaf5']}
      locations={[0, 0.2, 0.45, 0.72, 1]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.fill}
      pointerEvents="none"
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
  },
});
