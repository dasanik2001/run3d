import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLiveClock } from '../hooks/useLiveClock';
import { formatDuration } from '../utils/geo';
import { colors } from '../theme';

type Props = {
  playing: boolean;
  progress: number;
  durationSec: number;
  onToggle: () => void;
  onRestart: () => void;
};

export function ActivityPlaybackControls({
  playing,
  progress,
  durationSec,
  onToggle,
  onRestart,
}: Props) {
  const insets = useSafeAreaInsets();
  useLiveClock(playing);
  const elapsed = durationSec * progress;

  return (
    <View style={[styles.panel, { bottom: 108 + insets.bottom }]}>
      <View style={styles.row}>
        <Pressable style={styles.btn} onPress={onToggle}>
          <Text style={styles.btnText}>{playing ? 'Pause' : 'Play'}</Text>
        </Pressable>
        <Pressable style={[styles.btn, styles.secondary]} onPress={onRestart}>
          <Text style={styles.secondaryText}>Restart</Text>
        </Pressable>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
      <Text style={styles.time}>
        {formatDuration(elapsed)} / {formatDuration(durationSec)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    backgroundColor: 'rgba(11, 30, 34, 0.92)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    zIndex: 100,
    elevation: 100,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  btn: {
    flex: 1,
    backgroundColor: colors.orange,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  secondary: {
    backgroundColor: colors.tealDim,
    borderWidth: 1.5,
    borderColor: colors.tealGlow,
  },
  btnText: {
    color: colors.textOnOrange,
    fontWeight: '800',
    fontSize: 15,
  },
  secondaryText: {
    color: colors.tealLight,
    fontWeight: '700',
    fontSize: 15,
  },
  track: {
    height: 4,
    backgroundColor: colors.borderMuted,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.orange,
  },
  time: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
