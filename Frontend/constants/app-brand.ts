import { brand } from './brand';

export interface AppBrandVisual {
  iconColor: string;
  iconBackground: string;
  progressColor: string;
  progressTrack: string;
}

function defaultVisual(): AppBrandVisual {
  return {
    iconColor: brand.colors.primary,
    iconBackground: '#e7f6ef',
    progressColor: brand.colors.primary,
    progressTrack: 'rgba(45,190,142,0.2)',
  };
}

export function getAppBrandVisual(appName: string): AppBrandVisual {
  const name = appName.trim().toLowerCase();

  if (name.includes('instagram')) {
    return {
      iconColor: '#E1306C',
      iconBackground: '#f8dde8',
      progressColor: '#E1306C',
      progressTrack: 'rgba(225,48,108,0.2)',
    };
  }

  if (name.includes('tiktok')) {
    return {
      iconColor: '#121212',
      iconBackground: '#d8f4f3',
      progressColor: '#25F4EE',
      progressTrack: 'rgba(37,244,238,0.22)',
    };
  }

  if (name.includes('youtube')) {
    return {
      iconColor: '#FF0000',
      iconBackground: '#f9e0e0',
      progressColor: '#FF0000',
      progressTrack: 'rgba(255,0,0,0.16)',
    };
  }

  if (name.includes('message')) {
    return {
      iconColor: '#34C759',
      iconBackground: '#def4e3',
      progressColor: '#34C759',
      progressTrack: 'rgba(52,199,89,0.2)',
    };
  }

  return defaultVisual();
}
