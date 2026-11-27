export const brand = {
  name: 'Sage Mode',
  colors: {
    canvas: '#eefaf5',
    canvasGlow: '#baebd6',
    skyTint: '#9ED7E5',
    surface: '#ffffff',
    surfaceSoft: '#ddf3ea',
    border: '#c8ead9',
    ink: '#111111',
    inkSoft: '#5a7a6e',
    primary: '#2DBE8E',
    primarySoft: '#6FD3B0',
    accent: '#6EC3D9',
    accentSoft: '#9ED7E5',
    tabBar: '#f4fcf8',
    shadow: 'rgba(30, 90, 60, 0.08)',
    danger: '#FF8FAE'
  },
  gradients: {
    primaryStart: '#2DBE8E',
    primaryEnd: '#6FD3B0'
  },
  radius: {
    card: 30,
    panel: 36,
    pill: 999
  }
};

export const shadows = {
  card: {
    shadowColor: brand.colors.shadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 1,
    shadowRadius: 28,
    elevation: 10
  },
  soft: {
    shadowColor: brand.colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.8,
    shadowRadius: 18,
    elevation: 6
  }
};
