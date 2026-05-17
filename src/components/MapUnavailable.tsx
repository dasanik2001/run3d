import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

type Props = {
  title?: string;
};

export function MapUnavailable({
  title = 'Map unavailable',
}: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>
        Set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY in EAS secrets, enable Maps SDK for
        Android in Google Cloud, then rebuild the app.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'center',
  },
  body: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
