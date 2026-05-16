import { useCallback, useRef, useState } from 'react';
import { Animated } from 'react-native';
import type { AppMode } from '../screens/ModeSelectScreen';
import {
  SCREEN_WIDTH,
  runStackSpring,
  type StackPopControls,
} from './stackTransition';

const POP_DISTANCE_RATIO = 0.33;
const POP_VELOCITY = 0.4;

export function useActivityStackTransition() {
  const progress = useRef(new Animated.Value(0)).current;
  const [route, setRoute] = useState<AppMode | null>(null);
  const [renderedRoute, setRenderedRoute] = useState<AppMode | null>(null);
  const animatingRef = useRef(false);

  const push = useCallback(
    (mode: AppMode) => {
      if (animatingRef.current) return;
      setRoute(mode);
      setRenderedRoute(mode);
      progress.setValue(0);
      animatingRef.current = true;
      runStackSpring(progress, 1, () => {
        animatingRef.current = false;
      });
    },
    [progress],
  );

  const pop = useCallback(() => {
    if (!renderedRoute || animatingRef.current) return;
    animatingRef.current = true;
    runStackSpring(progress, 0, (finished) => {
      animatingRef.current = false;
      if (finished) {
        setRoute(null);
        setRenderedRoute(null);
      }
    });
  }, [progress, renderedRoute]);

  const applyGesture = useCallback(
    (dx: number) => {
      const p = Math.max(0, Math.min(1, 1 - dx / SCREEN_WIDTH));
      progress.setValue(p);
    },
    [progress],
  );

  const finishGesture = useCallback(
    (dx: number, vx: number) => {
      const shouldPop =
        dx >= SCREEN_WIDTH * POP_DISTANCE_RATIO ||
        (dx > 48 && vx > POP_VELOCITY);

      if (shouldPop) {
        pop();
        return;
      }

      animatingRef.current = true;
      runStackSpring(progress, 1, () => {
        animatingRef.current = false;
      });
    },
    [pop, progress],
  );

  const stackPop: StackPopControls = {
    onGestureMove: applyGesture,
    onGestureEnd: finishGesture,
  };

  const activityTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_WIDTH, 0],
  });

  const modesTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -SCREEN_WIDTH * 0.12],
  });

  const scrimOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.45],
  });

  return {
    route,
    renderedRoute,
    push,
    pop,
    stackPop,
    progress,
    activityTranslateX,
    modesTranslateX,
    scrimOpacity,
  };
}
