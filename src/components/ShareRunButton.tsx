import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

type Props = {
  onPress: () => void;
  compact?: boolean;
};

export function ShareRunButton({ onPress, compact }: Props) {
  return (
    <Pressable
      style={[styles.btn, compact && styles.compact]}
      onPress={onPress}
      hitSlop={8}
    >
      <Text style={styles.text}>Share run</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: colors.orange,
    borderWidth: 0,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 8,
    shadowColor: colors.orangeDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  compact: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 0,
    marginTop: 0,
  },
  text: {
    color: colors.textOnOrange,
    fontSize: 15,
    fontWeight: '800',
  },
});
