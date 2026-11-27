import React from 'react';
import { StyleSheet, View } from 'react-native';

type OnboardingCloudProps = {
  size: number;
  mood?: 'smile' | 'laugh';
};

export function OnboardingCloud({ size, mood = 'smile' }: OnboardingCloudProps) {
  const mouthWidth = size * 0.17;
  const mouthHeight = size * (mood === 'laugh' ? 0.09 : 0.07);

  return (
    <View style={[styles.cloudWrap, { width: size, height: size * 0.64 }]}>
      <View style={[styles.cloudBase, { width: size, height: size * 0.34, borderRadius: size * 0.17 }]} />
      <View
        style={[
          styles.cloudPuff,
          styles.cloudPuffLeft,
          { width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17 },
        ]}
      />
      <View
        style={[
          styles.cloudPuff,
          styles.cloudPuffCenter,
          { width: size * 0.42, height: size * 0.42, borderRadius: size * 0.21 },
        ]}
      />
      <View
        style={[
          styles.cloudPuff,
          styles.cloudPuffRight,
          { width: size * 0.34, height: size * 0.34, borderRadius: size * 0.17 },
        ]}
      />
      <View
        style={[
          styles.cloudHighlight,
          { width: size * 0.72, height: size * 0.18, borderRadius: size * 0.09 },
        ]}
      />
      <View
        style={[
          styles.eye,
          styles.eyeLeft,
          { width: size * 0.074, height: size * 0.074, borderRadius: size * 0.037 },
        ]}
      />
      <View
        style={[
          styles.eye,
          styles.eyeRight,
          { width: size * 0.074, height: size * 0.074, borderRadius: size * 0.037 },
        ]}
      />

      {mood === 'laugh' ? (
        <View
          style={[
            styles.laughMouth,
            {
              width: mouthWidth,
              height: mouthHeight,
              borderTopLeftRadius: mouthHeight * 0.65,
              borderTopRightRadius: mouthHeight * 0.65,
              borderBottomLeftRadius: mouthHeight * 0.95,
              borderBottomRightRadius: mouthHeight * 0.95,
            },
          ]}>
          <View
            style={[
              styles.tongue,
              {
                width: mouthWidth * 0.58,
                height: mouthHeight * 0.4,
                borderRadius: mouthHeight * 0.25,
              },
            ]}
          />
        </View>
      ) : (
        <View
          style={[
            styles.smile,
            {
              width: mouthWidth,
              height: mouthHeight,
              borderBottomWidth: size * 0.022,
              borderBottomLeftRadius: mouthWidth * 0.6,
              borderBottomRightRadius: mouthWidth * 0.6,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cloudWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  cloudBase: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: '#7EB2FF',
    shadowColor: 'rgba(73, 111, 181, 0.24)',
    shadowOpacity: 1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  cloudPuff: {
    position: 'absolute',
    backgroundColor: '#7EB2FF',
  },
  cloudPuffLeft: {
    left: '6%',
    bottom: '12%',
  },
  cloudPuffCenter: {
    top: 0,
  },
  cloudPuffRight: {
    right: '6%',
    bottom: '12%',
  },
  cloudHighlight: {
    position: 'absolute',
    top: '10%',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  eye: {
    position: 'absolute',
    top: '53%',
    backgroundColor: '#243043',
  },
  eyeLeft: {
    left: '36%',
  },
  eyeRight: {
    right: '36%',
  },
  smile: {
    position: 'absolute',
    top: '61%',
    borderBottomColor: '#243043',
  },
  laughMouth: {
    position: 'absolute',
    top: '59%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: '#243043',
    overflow: 'hidden',
  },
  tongue: {
    backgroundColor: '#6F93D9',
    marginBottom: -1,
  },
});
