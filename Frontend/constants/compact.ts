import { Platform, StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

type CompactStyles<T> = { [Name in keyof T]: ViewStyle | TextStyle | ImageStyle };

const ANDROID_SPACING_SCALE = 0.9;
const ANDROID_FONT_SCALE = 0.92;
const ANDROID_RADIUS_SCALE = 0.9;
const ANDROID_DIMENSION_SCALE = 0.92;
const ANDROID_POSITION_SCALE = 0.92;
const ANDROID_SHADOW_SCALE = 0.9;

const KEY_SKIP_LIST = new Set([
  'opacity',
  'flex',
  'flexGrow',
  'flexShrink',
  'zIndex',
  'elevation',
  'fontWeight',
  'aspectRatio',
]);

function clampTouchTarget(key: string, nextValue: number) {
  if ((key === 'height' || key === 'minHeight') && nextValue > 0) {
    return Math.max(38, nextValue);
  }
  return nextValue;
}

function scaleNumber(key: string, value: number) {
  if (!Number.isFinite(value)) return value;
  if (KEY_SKIP_LIST.has(key)) return value;

  let scaled = value;

  if (/fontSize|lineHeight|letterSpacing/i.test(key)) {
    scaled = value * ANDROID_FONT_SCALE;
  } else if (/padding|margin|gap|columnGap|rowGap/i.test(key)) {
    scaled = value * ANDROID_SPACING_SCALE;
  } else if (/borderRadius/i.test(key)) {
    scaled = value * ANDROID_RADIUS_SCALE;
  } else if (/width|height|minWidth|minHeight|maxWidth|maxHeight/i.test(key)) {
    scaled = value * ANDROID_DIMENSION_SCALE;
  } else if (/top|bottom|left|right/i.test(key)) {
    scaled = value * ANDROID_POSITION_SCALE;
  } else if (/shadowRadius|shadowOpacity/i.test(key)) {
    scaled = value * ANDROID_SHADOW_SCALE;
  } else if (key === 'shadowOffset') {
    return value;
  } else if (/borderWidth/i.test(key)) {
    return value;
  } else {
    return value;
  }

  const rounded = Math.round(scaled * 100) / 100;
  return clampTouchTarget(key, rounded);
}

function transformObject(
  value: unknown,
  keyHint = ''
): unknown {
  if (typeof value === 'number') {
    return scaleNumber(keyHint, value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => {
      if (typeof item === 'number') {
        return scaleNumber(keyHint, item);
      }
      if (item && typeof item === 'object') {
        return transformObject(item, keyHint);
      }
      return item;
    });
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  const entries = Object.entries(value as Record<string, unknown>);
  const mapped = entries.map(([key, nested]) => [key, transformObject(nested, key)]);
  return Object.fromEntries(mapped);
}

export function createCompactStyles<T extends CompactStyles<T>>(styles: T): T {
  if (Platform.OS !== 'android') {
    return StyleSheet.create(styles);
  }

  const compact = transformObject(styles) as T;
  return StyleSheet.create(compact);
}

