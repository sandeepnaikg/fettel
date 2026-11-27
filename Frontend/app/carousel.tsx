import React, { useEffect, useRef, useState } from 'react';
import { createCompactStyles } from '@/constants/compact';
import {
  Dimensions,
  FlatList,
  Pressable,
  Text,
  View,
  ViewToken,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OnboardingBackground } from '@/components/onboarding-background';
import { markOnboardingComplete } from '@/lib/onboarding-state';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: 'leaf' as const,
    title: "You've set\nthe stage.",
    bold: 'Your intentions are locked in.',
    body: 'Everything you just shared helps Sage Mode shape a space that feels right for you — from the very first session.',
  },
  {
    id: '2',
    icon: 'hourglass' as const,
    title: 'One thing\nat a time.',
    bold: 'Focus is a practice, not a talent.',
    body: 'Sage Mode helps you show up for one task, one moment, one session. Small and steady is how real progress happens.',
  },
  {
    id: '3',
    icon: 'sunny' as const,
    title: 'Are you\nready?',
    bold: 'Prepare for deep work.',
    body: "We've set the tone and cleared the noise. Your first focused session begins now — let's make it count.",
  },
];

const AUTO_INTERVAL = 2800;

export default function CarouselScreen() {
  const insets = useSafeAreaInsets();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatRef = useRef<FlatList>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const scrollToSlide = (index: number) => {
    flatRef.current?.scrollToOffset({
      offset: index * width,
      animated: true,
    });
  };

  // Auto-advance every AUTO_INTERVAL ms
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setActiveIndex(prev => {
        const next = prev + 1;
        if (next >= SLIDES.length) {
          clearInterval(timerRef.current!);
          return prev;
        }
        scrollToSlide(next);
        return next;
      });
    }, AUTO_INTERVAL);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Reset timer if user manually swipes
  const resetTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setActiveIndex(prev => {
        const next = prev + 1;
        if (next >= SLIDES.length) {
          clearInterval(timerRef.current!);
          return prev;
        }
        scrollToSlide(next);
        return next;
      });
    }, AUTO_INTERVAL);
  };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setActiveIndex(viewableItems[0].index);
      }
    }
  ).current;

  const finishOnboarding = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      await markOnboardingComplete();
    } catch (e) {
      console.warn('Failed to save onboarding completion:', e);
    }
    router.replace('/(tabs)');
  };

  const handleNext = async () => {
    if (activeIndex < SLIDES.length - 1) {
      await Haptics.selectionAsync();
      const next = activeIndex + 1;
      scrollToSlide(next);
      setActiveIndex(next);
      resetTimer();
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await finishOnboarding();
    }
  };

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <View style={[styles.root, { paddingBottom: Math.max(insets.bottom + 8, 24) }]}>
      <OnboardingBackground />

      {/* Skip link */}
      <View style={[styles.skipRow, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={finishOnboarding}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={flatRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        onScrollBeginDrag={resetTimer}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        onScrollToIndexFailed={({ index }) => {
          requestAnimationFrame(() => scrollToSlide(index));
        }}
        style={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.slide, { paddingTop: insets.top + 20 }]}>
            {/* Icon ring */}
            <View style={styles.iconRing}>
              <Ionicons name={item.icon} size={48} color="#2DBE8E" />
            </View>

            {/* Text content */}
            <View style={styles.textBlock}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.boldSub}>{item.bold}</Text>
              <Text style={styles.body}>{item.body}</Text>
            </View>
          </View>
        )}
      />

      {/* Dot indicators */}
      <View style={styles.dotsRow}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === activeIndex ? styles.dotActive : styles.dotInactive,
            ]}
          />
        ))}
      </View>

      {/* CTA button */}
      <View style={styles.buttonWrap}>
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={handleNext}>
          <Text style={styles.buttonText}>
            {isLast ? 'START YOUR FIRST SESSION' : 'NEXT →'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = createCompactStyles({
  root: {
    flex: 1,
    backgroundColor: '#eefaf5',
  },
  list: {
    flex: 1,
  },
  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 40,
  },
  iconRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: 'rgba(45,190,142,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 44,
    shadowColor: 'rgba(20,80,50,0.14)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 28,
    elevation: 10,
  },
  textBlock: {
    alignItems: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: '900',
    color: '#111111',
    textAlign: 'center',
    lineHeight: 52,
    letterSpacing: -1.6,
    marginBottom: 18,
  },
  boldSub: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111111',
    textAlign: 'center',
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 16,
    fontWeight: '400',
    color: '#444444',
    textAlign: 'center',
    lineHeight: 26,
    maxWidth: 300,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginBottom: 14,
  },
  dot: {
    width: 7,
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(17,17,17,0.18)',
  },
  dotActive: {
    backgroundColor: '#111111',
    transform: [{ scaleX: 1.9 }],
  },
  dotInactive: {
    backgroundColor: 'rgba(17,17,17,0.18)',
  },
  buttonWrap: {
    paddingHorizontal: 24,
  },
  button: {
    backgroundColor: '#050505',
    borderRadius: 999,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(0,0,0,0.30)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
  },
  buttonPressed: {
    opacity: 0.80,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  skipRow: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
    alignItems: 'flex-end',
  },
  skipText: {
    color: '#444444',
    fontSize: 15,
    fontWeight: '700',
    opacity: 0.7,
  },
});
