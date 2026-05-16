import { StyleSheet } from 'react-native';
import { colors } from './colors';

/** Primary CTA — orange fill, high contrast */
export const ctaPrimary = StyleSheet.create({
  base: {
    backgroundColor: colors.orange,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  text: {
    color: colors.textOnOrange,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  disabled: {
    opacity: 0.6,
  },
});

/** Secondary — teal outline on dark surface */
export const ctaSecondary = StyleSheet.create({
  base: {
    backgroundColor: colors.tealDim,
    borderWidth: 1.5,
    borderColor: colors.tealGlow,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: colors.tealLight,
    fontSize: 16,
    fontWeight: '700',
  },
});

export const linkText = {
  color: colors.tealLight,
  fontSize: 15,
  fontWeight: '700',
} as const;

export const screen = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  panel: {
    backgroundColor: 'rgba(11, 30, 34, 0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
