import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ActivityStatus } from '../types/activity';
import { colors } from '../theme';

type Props = {
  status: ActivityStatus;
  isStarting?: boolean;
  isFinishing?: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  hasRoute: boolean;
};

export function ControlBar({
  status,
  isStarting = false,
  isFinishing = false,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  hasRoute,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 12) + 16 }]}>
      {status === 'idle' && (
        <Pressable
          style={[styles.btn, styles.primary, isStarting && styles.btnDisabled]}
          onPress={onStart}
          disabled={isStarting}
        >
          <Text style={styles.primaryText}>
            {isStarting ? 'Starting…' : 'Start activity'}
          </Text>
        </Pressable>
      )}
      {status === 'recording' && (
        <View style={styles.row}>
          <Pressable style={[styles.btn, styles.secondary]} onPress={onPause}>
            <Text style={styles.secondaryText}>Pause</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.danger, isFinishing && styles.btnDisabled]}
            onPress={onStop}
            disabled={isFinishing}
            hitSlop={8}
          >
            <Text style={styles.primaryText}>
              {isFinishing ? 'Saving…' : 'Finish'}
            </Text>
          </Pressable>
        </View>
      )}
      {status === 'paused' && (
        <View style={styles.row}>
          <Pressable
            style={[styles.btn, styles.primary]}
            onPress={onResume}
            disabled={isFinishing}
          >
            <Text style={styles.primaryText}>Resume</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.dangerOutline, isFinishing && styles.btnDisabled]}
            onPress={onStop}
            disabled={isFinishing}
            hitSlop={8}
          >
            <Text style={styles.dangerText}>
              {isFinishing ? 'Saving…' : 'Finish'}
            </Text>
          </Pressable>
        </View>
      )}
      {status === 'idle' && hasRoute && (
        <Pressable style={styles.link} onPress={onReset}>
          <Text style={styles.linkText}>Clear route</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    gap: 12,
    zIndex: 100,
    elevation: 100,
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
    fontSize: 16,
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
    paddingVertical: 8,
  },
  linkText: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '600',
  },
});
