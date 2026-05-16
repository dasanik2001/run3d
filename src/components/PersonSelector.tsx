import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ParticipantRun } from '../types/group';
import { colors } from '../theme';

type Props = {
  participants: ParticipantRun[];
  selectedUserId: string;
  onSelect: (userId: string) => void;
};

export function PersonSelector({
  participants,
  selectedUserId,
  onSelect,
}: Props) {
  if (participants.length <= 1) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Preview runner</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {participants.map((p) => {
          const active = p.userId === selectedUserId;
          return (
            <Pressable
              key={p.userId}
              style={[
                styles.chip,
                active && styles.chipActive,
                { borderColor: p.color },
              ]}
              onPress={() => onSelect(p.userId)}
            >
              <View style={[styles.dot, { backgroundColor: p.color }]} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {p.displayName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    marginTop: 8,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  row: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    backgroundColor: 'rgba(11, 30, 34, 0.85)',
  },
  chipActive: {
    backgroundColor: colors.surfaceAlt,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.text,
  },
});
