import { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import type { SavedActivity } from '../types/activity';
import { estimateCalories, formatCalories } from '../utils/calories';
import { formatDistance, formatDuration } from '../utils/geo';
import { pointsToSvgPolyline } from '../utils/routeToSvg';
import { colors } from '../theme';

export const SHARE_CARD_WIDTH = 360;
export const SHARE_CARD_HEIGHT = 440;
const MAP_HEIGHT = 260;

type Props = {
  activity: SavedActivity;
  routeColor?: string;
};

export const ActivityShareCard = forwardRef<View, Props>(function ActivityShareCard(
  { activity, routeColor = colors.mapRoute },
  ref,
) {
  const polyline = pointsToSvgPolyline(
    activity.points,
    SHARE_CARD_WIDTH,
    MAP_HEIGHT,
  );
  const calories = estimateCalories(activity.durationSec);

  return (
    <View
      ref={ref}
      style={styles.card}
      collapsable={false}
    >
      <View style={styles.mapArea}>
        <Svg width={SHARE_CARD_WIDTH} height={MAP_HEIGHT}>
          {polyline.length > 0 && (
            <Polyline
              points={polyline}
              fill="none"
              stroke={routeColor}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </Svg>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.label}>Time</Text>
          <Text style={styles.value}>{formatDuration(activity.durationSec)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.label}>Distance</Text>
          <Text style={styles.value}>{formatDistance(activity.distanceM)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.label}>Avg calories</Text>
          <Text style={styles.value}>{formatCalories(calories)}</Text>
        </View>
      </View>
      <Text style={styles.brand}>Run3D</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: SHARE_CARD_WIDTH,
    height: SHARE_CARD_HEIGHT,
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  mapArea: {
    width: SHARE_CARD_WIDTH,
    height: MAP_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 8,
    marginTop: 16,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  label: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  value: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  brand: {
    marginTop: 14,
    color: colors.orangeLight,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
});
