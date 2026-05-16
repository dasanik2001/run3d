import { StyleSheet, Text, View } from 'react-native';
import type { ActivityStatus } from '../types/activity';
import { colors } from '../theme';

type Props = {
  status: ActivityStatus;
  backgroundGranted: boolean;
};

export function BackgroundBanner({ status, backgroundGranted }: Props) {
  if (status !== 'recording') return null;

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>
        {backgroundGranted
          ? 'Recording in background — you can lock the screen'
          : 'Recording — allow Always location for background tracking'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 10,
    backgroundColor: colors.tealDim,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.tealGlow,
  },
  text: {
    color: colors.tealMuted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});
