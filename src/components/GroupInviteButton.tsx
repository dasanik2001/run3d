import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

type ButtonProps = {
  groupId: string | null;
  onPress: () => void;
};

/** Shared header pill — same in Track a run and Go for a ride. */
export function GroupInviteButton({ groupId, onPress }: ButtonProps) {
  return (
    <Pressable
      style={[styles.btn, groupId ? styles.btnActive : styles.btnInvite]}
      onPress={onPress}
      hitSlop={8}
    >
      <Text style={[styles.btnText, groupId ? styles.btnTextActive : styles.btnTextInvite]}>
        {groupId ? 'Group' : 'Invite'}
      </Text>
    </Pressable>
  );
}

type HintProps = {
  groupId: string | null;
  inviteCode: string | null;
  /** Optional suffix, e.g. "Alex nearby" */
  suffix?: string;
};

export function GroupInviteHint({ groupId, inviteCode, suffix }: HintProps) {
  if (!groupId || !inviteCode) return null;

  return (
    <View style={styles.hintWrap}>
      <Text style={styles.hint}>
        Group active · code {inviteCode}
        {suffix ? ` · ${suffix}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  btnInvite: {
    backgroundColor: colors.orangeDim,
    borderColor: colors.orangeGlow,
  },
  btnActive: {
    backgroundColor: colors.tealDim,
    borderColor: colors.tealGlow,
  },
  btnText: {
    fontWeight: '700',
    fontSize: 12,
  },
  btnTextInvite: {
    color: colors.orangeLight,
  },
  btnTextActive: {
    color: colors.tealLight,
  },
  hintWrap: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  hint: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
});
