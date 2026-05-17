import {
  Animated,
  StyleSheet,
  View,
  type GestureResponderHandlers,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  ModeMotionTabs,
  type ModeTabId,
} from './ModeMotionTabs';

type Props = {
  activeId: ModeTabId;
  onChange: (id: ModeTabId) => void;
  tabPosition: Animated.Value;
  onSelectIndex: (index: number) => void;
  panHandlers: GestureResponderHandlers;
  style?: StyleProp<ViewStyle>;
};

/** Bottom tab dock — swipe anywhere on this pill to change mode. */
export function ModeTabDock({
  activeId,
  onChange,
  tabPosition,
  onSelectIndex,
  panHandlers,
  style,
}: Props) {
  return (
    <View style={[styles.outer, style]} {...panHandlers}>
      <BlurView intensity={40} tint="dark" style={styles.blur}>
        <View style={styles.tint}>
          <ModeMotionTabs
            activeId={activeId}
            onChange={onChange}
            tabPosition={tabPosition}
            onSelectIndex={onSelectIndex}
            style={styles.tabs}
          />
        </View>
      </BlurView>
    </View>
  );
}

const DOCK_RADIUS = 28;

const styles = StyleSheet.create({
  outer: {
    borderRadius: DOCK_RADIUS,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  blur: {
    borderRadius: DOCK_RADIUS,
    overflow: 'hidden',
  },
  tint: {
    borderRadius: DOCK_RADIUS,
    backgroundColor: 'rgba(7, 20, 23, 0.55)',
    overflow: 'hidden',
  },
  tabs: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderRadius: DOCK_RADIUS - 4,
  },
});
