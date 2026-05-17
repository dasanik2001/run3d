import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalBackdrop } from './ModalBackdrop';
import { colors } from '../theme';
import type { ActivitySummary, SavedActivity } from '../types/activity';
import {
  deleteActivity,
  listActivitySummaries,
  loadActivity,
  syncActivitiesWithCloud,
} from '../storage/activityStorage';
import {
  formatDistance,
  formatDuration,
} from '../utils/geo';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelectActivity: (activity: SavedActivity) => void;
  onShareActivity?: (activity: SavedActivity) => void;
};

export function ActivityHistoryModal({
  visible,
  onClose,
  onSelectActivity,
  onShareActivity,
}: Props) {
  const insets = useSafeAreaInsets();
  const [summaries, setSummaries] = useState<ActivitySummary[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await syncActivitiesWithCloud();
    } catch {
      /* use local cache if offline */
    }
    const list = await listActivitySummaries();
    setSummaries(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (visible) void refresh();
  }, [visible, refresh]);

  const open = async (id: string) => {
    const activity = await loadActivity(id);
    if (activity) {
      onSelectActivity(activity);
      onClose();
    }
  };

  const remove = async (id: string) => {
    await deleteActivity(id);
    await refresh();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <ModalBackdrop onDismiss={onClose} style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: 32 + insets.bottom }]}>
          <View style={styles.header}>
            <Text style={styles.title}>Saved activities</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.close}>Close</Text>
            </Pressable>
          </View>
          {loading ? (
            <ActivityIndicator color={colors.orange} style={styles.loader} />
          ) : summaries.length === 0 ? (
            <Text style={styles.empty}>
              No saved recordings yet. Finish an activity to save it here.
            </Text>
          ) : (
            <ScrollView contentContainerStyle={styles.list}>
              {summaries.map((item) => (
                <View key={item.id} style={styles.card}>
                  <Pressable onPress={() => void open(item.id)}>
                    <Text style={styles.date}>
                      {new Date(item.endedAt).toLocaleString()}
                    </Text>
                    <Text style={styles.meta}>
                      {formatDistance(item.distanceM)} ·{' '}
                      {formatDuration(item.durationSec)}
                    </Text>
                  </Pressable>
                  <View style={styles.actions}>
                    {onShareActivity && (
                      <Pressable
                        style={styles.iconBtn}
                        accessibilityLabel="Share activity"
                        onPress={async () => {
                          const full = await loadActivity(item.id);
                          if (full) onShareActivity(full);
                        }}
                        hitSlop={6}
                      >
                        <Ionicons
                          name="share-outline"
                          size={22}
                          color={colors.tealLight}
                        />
                      </Pressable>
                    )}
                    <Pressable
                      style={styles.iconBtn}
                      accessibilityLabel="Delete activity"
                      onPress={() => void remove(item.id)}
                      hitSlop={6}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={22}
                        color="#f87171"
                      />
                    </Pressable>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </ModalBackdrop>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '75%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  close: {
    color: colors.tealLight,
    fontSize: 16,
    fontWeight: '600',
  },
  loader: {
    marginVertical: 32,
  },
  empty: {
    color: colors.textSecondary,
    textAlign: 'center',
    padding: 24,
    lineHeight: 22,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  date: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealDim,
  },
});
