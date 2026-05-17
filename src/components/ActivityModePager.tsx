import { Animated, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { MODE_TABS } from './ModeMotionTabs';

type Props = {
  translateX: Animated.AnimatedInterpolation<number> | Animated.Value;
  pagerWidth: number;
  onLayoutWidth: (width: number) => void;
  children: React.ReactNode[];
};

export function ActivityModePager({
  translateX,
  pagerWidth,
  onLayoutWidth,
  children,
}: Props) {
  const onLayout = (e: LayoutChangeEvent) => {
    onLayoutWidth(e.nativeEvent.layout.width);
  };

  const panes = MODE_TABS.map((tab, i) => (
    <View
      key={tab.id}
      style={[styles.pane, pagerWidth > 0 && { width: pagerWidth }]}
    >
      {children[i]}
    </View>
  ));

  return (
    <View style={styles.slot} onLayout={onLayout}>
      {pagerWidth > 0 ? (
        <Animated.View
          style={[
            styles.track,
            {
              width: pagerWidth * MODE_TABS.length,
              transform: [{ translateX }],
            },
          ]}
        >
          {panes}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
    overflow: 'hidden',
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    height: '100%',
  },
  pane: {
    flex: 1,
    height: '100%',
  },
});
