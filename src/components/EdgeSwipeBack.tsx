import { useEffect, useMemo, useRef } from 'react';
import { BackHandler, PanResponder, StyleSheet, View, type ViewProps } from 'react-native';
import type { StackPopControls } from '../navigation/stackTransition';

const EDGE_WIDTH = 28;
const SWIPE_DISTANCE = 72;
const SWIPE_VELOCITY = 0.35;

type Props = ViewProps & {
  enabled?: boolean;
  onBack: () => void;
  /** Drives stack slide with the finger; on release completes pop or snaps back. */
  interactivePop?: StackPopControls;
  children: React.ReactNode;
};

/**
 * iOS-style back: swipe right from the left screen edge.
 * Only the narrow edge strip captures touches so maps/scrolls stay usable.
 */
export function EdgeSwipeBack({
  enabled = true,
  onBack,
  interactivePop,
  children,
  style,
  ...rest
}: Props) {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const interactiveRef = useRef(interactivePop);
  interactiveRef.current = interactivePop;

  useEffect(() => {
    if (!enabled) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBackRef.current();
      return true;
    });
    return () => sub.remove();
  }, [enabled]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => enabled,
        onMoveShouldSetPanResponder: (_, gesture) => {
          if (!enabled) return false;
          const { dx, dy } = gesture;
          return dx > 6 && Math.abs(dx) > Math.abs(dy) * 1.1;
        },
        onPanResponderMove: (_, gesture) => {
          if (!enabled) return;
          if (interactiveRef.current && gesture.dx > 0) {
            interactiveRef.current.onGestureMove(gesture.dx);
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (!enabled) return;
          const { dx, vx } = gesture;
          if (interactiveRef.current && dx > 0) {
            interactiveRef.current.onGestureEnd(dx, vx);
            return;
          }
          if (
            dx >= SWIPE_DISTANCE ||
            (dx > 40 && vx > SWIPE_VELOCITY)
          ) {
            onBackRef.current();
          }
        },
        onPanResponderTerminate: (_, gesture) => {
          if (!enabled) return;
          const { dx, vx } = gesture;
          if (interactiveRef.current && dx > 0) {
            interactiveRef.current.onGestureEnd(dx, vx);
            return;
          }
          if (
            dx >= SWIPE_DISTANCE ||
            (dx > 40 && vx > SWIPE_VELOCITY)
          ) {
            onBackRef.current();
          }
        },
      }),
    [enabled],
  );

  return (
    <View style={[styles.root, style]} {...rest}>
      {children}
      {enabled && (
        <View
          style={styles.edge}
          {...panResponder.panHandlers}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  edge: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: EDGE_WIDTH,
    zIndex: 1000,
    elevation: 1000,
  },
});
