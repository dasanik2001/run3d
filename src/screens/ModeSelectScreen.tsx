import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme';

export type AppMode = 'run' | 'ride';

type Props = {
  onSelect: (mode: AppMode) => void;
};

export function ModeSelectScreen({ onSelect }: Props) {
  const { user, signOut } = useAuth();
  const colorScheme = useColorScheme();

  return (
    <Screen
      style={styles.safe}
      topChrome={
        <Text
          style={[
            styles.brand,
            colorScheme === 'light' && styles.brandOnChrome,
          ]}
        >
          Run3D
        </Text>
      }
    >
      <StatusBar style={colorScheme === 'light' ? 'dark' : 'light'} />
      <View style={styles.container}>
        <Text style={styles.title}>What are you doing today?</Text>
        <Text style={styles.sub}>{user?.email}</Text>

        <Pressable style={[styles.card, styles.runCard]} onPress={() => onSelect('run')}>
          <Text style={styles.cardEmoji}>🏃</Text>
          <Text style={styles.cardTitle}>Track a run</Text>
          <Text style={styles.cardDesc}>
            Record your route, stats, playback & share PNG
          </Text>
          <View style={styles.cardCta}>
            <Text style={styles.cardCtaText}>Start tracking</Text>
          </View>
        </Pressable>

        <Pressable style={[styles.card, styles.rideCard]} onPress={() => onSelect('ride')}>
          <Text style={styles.cardEmoji}>🚴</Text>
          <Text style={styles.cardTitle}>Go for a ride</Text>
          <Text style={styles.cardDesc}>
            Navigate to a destination with friends live on the map
          </Text>
          <View style={[styles.cardCta, styles.cardCtaRide]}>
            <Text style={styles.cardCtaText}>Plan a ride</Text>
          </View>
        </Pressable>

        <Pressable style={styles.signOut} onPress={() => void signOut()}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 16,
  },
  brand: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
    textAlign: 'center',
  },
  brandOnChrome: {
    color: colors.bg,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
  sub: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 8,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    gap: 4,
  },
  runCard: {
    backgroundColor: colors.tealDim,
    borderColor: colors.tealGlow,
  },
  rideCard: {
    backgroundColor: colors.orangeDim,
    borderColor: colors.orangeGlow,
  },
  cardEmoji: {
    fontSize: 28,
    marginBottom: 8,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  cardDesc: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 6,
    lineHeight: 20,
  },
  cardCta: {
    marginTop: 14,
    alignSelf: 'flex-start',
    backgroundColor: colors.orange,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  cardCtaRide: {
    backgroundColor: colors.orange,
  },
  cardCtaText: {
    color: colors.textOnOrange,
    fontSize: 14,
    fontWeight: '800',
  },
  signOut: {
    alignItems: 'center',
    marginTop: 16,
  },
  signOutText: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '600',
  },
});
