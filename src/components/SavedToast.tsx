import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SavedActivity } from '../types/activity';
import { formatDistance, formatDuration } from '../utils/geo';
import { colors } from '../theme';

type Props = {
  activity: SavedActivity | null;
  onShare?: () => void;
};

export function SavedToast({ activity, onShare }: Props) {
  if (!activity) return null;

  return (
    <View style={styles.toast}>
      <Text style={styles.title}>Activity saved</Text>
      <Text style={styles.meta}>
        {formatDistance(activity.distanceM)} ·{' '}
        {formatDuration(activity.durationSec)}
      </Text>
      {onShare && (
        <Pressable style={styles.shareBtn} onPress={onShare}>
          <Text style={styles.shareText}>Share transparent PNG</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 12,
    backgroundColor: colors.tealDim,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.tealGlow,
  },
  title: {
    color: colors.tealLight,
    fontWeight: '700',
    fontSize: 14,
  },
  meta: {
    color: colors.text,
    fontSize: 13,
    marginTop: 4,
  },
  shareBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: colors.orange,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  shareText: {
    color: colors.textOnOrange,
    fontSize: 13,
    fontWeight: '800',
  },
});
