import { useCallback, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { colors } from '../theme';

export type ModeTabId = 'run' | 'ride';

type TabDef = {
  id: ModeTabId;
  label: string;
  shortLabel: string;
};

export const MODE_TABS: TabDef[] = [
  { id: 'run', label: 'Track a run', shortLabel: 'Run' },
  { id: 'ride', label: 'Go for a ride', shortLabel: 'Ride' },
];

const TABS = MODE_TABS;

export function modeTabIndex(id: ModeTabId): number {
  return MODE_TABS.findIndex((t) => t.id === id);
}

export function modeTabAt(index: number): ModeTabId {
  return MODE_TABS[index]?.id ?? 'run';
}

type Props = {
  activeId: ModeTabId;
  onChange: (id: ModeTabId) => void;
  /** Fractional index (0…n-1) — same value that drives the activity pager. */
  tabPosition: Animated.Value;
  onSelectIndex: (index: number) => void;
  style?: StyleProp<ViewStyle>;
};

export function ModeMotionTabs({
  activeId,
  onChange,
  tabPosition,
  onSelectIndex,
  style,
}: Props) {
  const [barWidth, setBarWidth] = useState(0);

  const tabWidth = barWidth > 0 ? (barWidth - 10) / TABS.length : 0;

  const selectIndex = useCallback(
    (index: number) => {
      if (!TABS[index]) return;
      onSelectIndex(index);
    },
    [onSelectIndex],
  );

  const onBarLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  const indicatorX =
    tabWidth > 0
      ? tabPosition.interpolate({
          inputRange: TABS.map((_, i) => i),
          outputRange: TABS.map((_, i) => 5 + i * tabWidth),
          extrapolate: 'clamp',
        })
      : 0;

  return (
    <View style={[styles.wrap, style]} onLayout={onBarLayout}>
      {tabWidth > 0 ? (
        <Animated.View
          style={[
            styles.indicatorSlot,
            {
              width: tabWidth,
              transform: [{ translateX: indicatorX }],
            },
          ]}
          pointerEvents="none"
        >
          <BlurView intensity={48} tint="dark" style={styles.glassBlur}>
            <View style={styles.glassTint} />
          </BlurView>
        </Animated.View>
      ) : null}

      {TABS.map((tab, index) => {
        const selected = tab.id === activeId;
        return (
          <Pressable
            key={tab.id}
            style={styles.tab}
            onPress={() => selectIndex(index)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <Text style={[styles.tabText, selected && styles.tabTextSelected]}>
              {tab.shortLabel}
            </Text>
            <Text
              style={[styles.tabSub, selected && styles.tabSubSelected]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(7, 20, 23, 0.65)',
    borderRadius: 24,
    padding: 5,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    position: 'relative',
    overflow: 'hidden',
  },
  indicatorSlot: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 0,
    borderRadius: 20,
    overflow: 'hidden',
  },
  glassBlur: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  glassTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tabTextSelected: {
    color: colors.text,
    fontWeight: '800',
  },
  tabSub: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
    opacity: 0.75,
  },
  tabSubSelected: {
    color: colors.tealMuted,
    opacity: 1,
  },
});
