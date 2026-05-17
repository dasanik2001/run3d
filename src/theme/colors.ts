/**
 * Run3D — Teal + orange design system
 * Teal: brand, surfaces, navigation accents
 * Orange: primary CTAs and high-intent actions
 */
export const colors = {
  bg: '#0b1e22',
  bgElevated: '#122a2f',
  surface: '#16363c',
  surfaceAlt: '#1d454c',

  border: 'rgba(45, 212, 191, 0.22)',
  borderMuted: 'rgba(143, 180, 184, 0.28)',

  teal: '#14b8a6',
  tealLight: '#2dd4bf',
  tealMuted: '#5eead4',
  tealDim: 'rgba(20, 184, 166, 0.14)',
  tealGlow: 'rgba(45, 212, 191, 0.35)',

  orange: '#f97316',
  orangeLight: '#fb923c',
  orangeDark: '#ea580c',
  orangeDim: 'rgba(249, 115, 22, 0.18)',
  orangeGlow: 'rgba(249, 115, 22, 0.4)',

  text: '#ecfdf5',
  textSecondary: '#a8c5c9',
  textMuted: '#6b8a90',
  textOnOrange: '#1a1208',
  textOnTeal: '#042f2e',

  danger: '#f43f5e',
  dangerDim: 'rgba(244, 63, 94, 0.15)',
  warning: '#fbbf24',
  warningDim: 'rgba(251, 191, 36, 0.12)',
  success: '#2dd4bf',

  overlay: 'rgba(0, 0, 0, 0.55)',
  mapRoute: '#2dd4bf',
  mapRouteRide: '#fb923c',

  /** Status bar / home-indicator bands (distinct from main content) */
  safeAreaChromeLight: '#e4e8e9',
  safeAreaChromeDark: '#071a1e',
} as const;
