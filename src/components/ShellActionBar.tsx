import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useActivityShellOptional } from '../contexts/ActivityShellContext';
import type { ShellActionButton } from '../contexts/ActivityShellContext';
import { colors } from '../theme';

function ActionButton({ action }: { action: ShellActionButton }) {
  const variant = action.variant ?? 'primary';
  const textStyle =
    variant === 'secondary'
      ? styles.secondaryText
      : variant === 'dangerOutline'
        ? styles.dangerText
        : styles.primaryText;

  return (
    <Pressable
      style={[
        styles.btn,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'danger' && styles.danger,
        variant === 'dangerOutline' && styles.dangerOutline,
        (action.disabled || action.loading) && styles.btnDisabled,
      ]}
      onPress={action.onPress}
      disabled={action.disabled || action.loading}
    >
      {action.loading ? (
        <ActivityIndicator
          color={
            variant === 'secondary' || variant === 'dangerOutline'
              ? colors.tealLight
              : colors.textOnOrange
          }
        />
      ) : (
        <Text style={textStyle}>{action.label}</Text>
      )}
    </Pressable>
  );
}

/** Primary / recording controls rendered above the mode tab dock. */
export function ShellActionBar() {
  const ctx = useActivityShellOptional();
  const { actions } = ctx ?? { actions: { visible: false } };

  if (!actions.visible) {
    return null;
  }

  const hasRow = actions.primary && actions.secondary;

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {hasRow ? (
        <View style={styles.row}>
          <ActionButton action={actions.secondary!} />
          <ActionButton action={actions.primary!} />
        </View>
      ) : actions.primary ? (
        <ActionButton action={actions.primary} />
      ) : null}

      {actions.link ? (
        <Pressable style={styles.link} onPress={actions.link.onPress}>
          <Text style={styles.linkText}>{actions.link.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Approximate height reserved above the tab dock when the bar is shown. */
export const SHELL_ACTION_BAR_HEIGHT = 56;
export const SHELL_ACTION_BAR_GAP = 10;

const styles = StyleSheet.create({
  wrap: {
    gap: SHELL_ACTION_BAR_GAP,
    marginBottom: SHELL_ACTION_BAR_GAP,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: SHELL_ACTION_BAR_HEIGHT,
  },
  primary: {
    backgroundColor: colors.orange,
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  secondary: {
    backgroundColor: colors.tealDim,
    borderWidth: 1.5,
    borderColor: colors.tealGlow,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  dangerOutline: {
    backgroundColor: colors.dangerDim,
    borderWidth: 1.5,
    borderColor: 'rgba(244, 63, 94, 0.45)',
  },
  primaryText: {
    color: colors.textOnOrange,
    fontSize: 17,
    fontWeight: '800',
  },
  secondaryText: {
    color: colors.tealLight,
    fontSize: 16,
    fontWeight: '700',
  },
  dangerText: {
    color: '#fecdd3',
    fontSize: 16,
    fontWeight: '700',
  },
  link: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  linkText: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '600',
  },
});
