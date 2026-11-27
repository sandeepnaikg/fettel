import { Platform } from 'react-native';

import { brand } from '@/constants/brand';

export const Colors = {
  light: {
    text: brand.colors.ink,
    background: brand.colors.canvas,
    tint: brand.colors.primary,
    icon: brand.colors.inkSoft,
    tabIconDefault: brand.colors.inkSoft,
    tabIconSelected: brand.colors.primary,
  },
  dark: {
    text: brand.colors.ink,
    background: brand.colors.canvas,
    tint: brand.colors.primary,
    icon: brand.colors.inkSoft,
    tabIconDefault: brand.colors.inkSoft,
    tabIconSelected: brand.colors.primary,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
