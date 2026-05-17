import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Screen } from './Screen';
import { colors } from '../theme';

const MODES = [
  { emoji: '🏃', label: 'Running' },
  { emoji: '🚴', label: 'Cycling' },
  { emoji: '🏍️', label: 'Riding' },
] as const;

const CYCLE_MS = 700;

export function ActivityBootSplash() {
  const [index, setIndex] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const tick = () => {
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 0,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 0.88,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished) return;
        setIndex((i) => (i + 1) % MODES.length);
        Animated.parallel([
          Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            tension: 120,
            friction: 8,
          }),
          Animated.timing(fade, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }),
        ]).start();
      });
    };

    const id = setInterval(tick, CYCLE_MS);
    return () => clearInterval(id);
  }, [fade, scale]);

  const mode = MODES[index];

  return (
    <Screen style={styles.screen}>
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.iconRing,
            { opacity: fade, transform: [{ scale }] },
          ]}
        >
          <Text style={styles.emoji}>{mode.emoji}</Text>
          <Text style={styles.modeLabel}>{mode.label}</Text>
        </Animated.View>

        <Text style={styles.title}>Run3D</Text>
        <Text style={styles.subtitle}>Loading your runs and rides</Text>

        <View style={styles.dots}>
          {MODES.map((m, i) => (
            <View
              key={m.label}
              style={[styles.dot, i === index && styles.dotActive]}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(45, 212, 191, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  emoji: {
    fontSize: 52,
  },
  modeLabel: {
    marginTop: 6,
    color: colors.tealMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.tealLight,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.borderMuted,
  },
  dotActive: {
    backgroundColor: colors.tealLight,
    width: 20,
  },
});
