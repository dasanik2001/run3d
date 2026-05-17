import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { useLiveClock } from '../hooks/useLiveClock';
import type { ActivityStats } from '../hooks/useActivityTracker';
import type { ActiveSession, ActivityStatus } from '../types/activity';
import { getDurationSec } from '../services/recordingSession';
import {
  formatDistance,
  formatDuration,
  formatPace,
  formatSpeed,
} from '../utils/geo';

type Props = {
  stats: ActivityStats;
  status: ActivityStatus;
  startedAt?: number;
  pausedAccumMs?: number;
  pauseStartedAt?: number | null;
};

export function StatsOverlay({
  stats,
  status,
  startedAt,
  pausedAccumMs = 0,
  pauseStartedAt = null,
}: Props) {
  const active = status === 'recording' || status === 'paused';
  const nowMs = useLiveClock(active);

  if (!active) return null;

  const durationSec =
    startedAt != null
      ? getDurationSec(
          {
            startedAt,
            pausedAccumMs,
            pauseStartedAt,
            status: status === 'paused' ? 'paused' : 'recording',
          } as ActiveSession,
          nowMs,
        )
      : stats.durationSec;

  return (
    <View
      style={[
        styles.panel,
        { top: 8, left: 16, right: 16 },
      ]}
    >
      <View style={styles.row}>
        <Stat label="Distance" value={formatDistance(stats.distanceM)} large />
        <Stat label="Time" value={formatDuration(durationSec)} large />
      </View>
      <View style={styles.row}>
        <Stat label="Pace" value={formatPace(durationSec, stats.distanceM)} />
        <Stat
          label="Speed"
          value={formatSpeed(stats.currentSpeedMps)}
        />
        <Stat
          label="Elev +"
          value={
            stats.elevationGainM > 0
              ? `${Math.round(stats.elevationGainM)} m`
              : '—'
          }
        />
      </View>
      {status === 'paused' && (
        <Text style={styles.paused}>Paused</Text>
      )}
    </View>
  );
}

function Stat({
  label,
  value,
  large,
}: {
  label: string;
  value: string;
  large?: boolean;
}) {
  return (
    <View style={styles.stat}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, large && styles.valueLarge]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    backgroundColor: 'rgba(11, 30, 34, 0.9)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  stat: {
    flex: 1,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  value: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  valueLarge: {
    fontSize: 26,
  },
  paused: {
    color: colors.warning,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
});
