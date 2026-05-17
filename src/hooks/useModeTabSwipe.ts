import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  type GestureResponderHandlers,
} from 'react-native';
import { runStackSpring } from '../navigation/stackTransition';
import {
  MODE_TABS,
  modeTabAt,
  modeTabIndex,
  type ModeTabId,
} from '../components/ModeMotionTabs';

const SWIPE_COMMIT_DISTANCE = 48;
const SWIPE_COMMIT_VELOCITY = 0.35;
const HORIZONTAL_LOCK_PX = 10;
const HORIZONTAL_DOMINANCE = 1.2;

function resolveIndex(dx: number, vx: number, current: number): number {
  if (
    dx >= SWIPE_COMMIT_DISTANCE ||
    (dx > 20 && vx > SWIPE_COMMIT_VELOCITY)
  ) {
    return Math.min(MODE_TABS.length - 1, current + 1);
  }
  if (
    dx <= -SWIPE_COMMIT_DISTANCE ||
    (dx < -20 && vx < -SWIPE_COMMIT_VELOCITY)
  ) {
    return Math.max(0, current - 1);
  }
  return current;
}

type Options = {
  activeId: ModeTabId;
  onChange: (id: ModeTabId) => void;
};

/**
 * Single fractional index (0 = Run, 1 = Ride, …) drives both the activity pager
 * and the tab glass indicator so movement stays in sync.
 */
export function useModeTabSwipe({ activeId, onChange }: Options) {
  const [pagerWidth, setPagerWidth] = useState(0);
  const indexRef = useRef(modeTabIndex(activeId));
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  /** Fractional tab index — shared by pager translateX and tab indicator. */
  const tabPosition = useRef(
    new Animated.Value(modeTabIndex(activeId)),
  ).current;
  const animatingRef = useRef(false);

  const activeIndex = modeTabIndex(activeId);
  const maxIndex = MODE_TABS.length - 1;

  const snapToIndex = useCallback(
    (index: number, animated: boolean, notify: boolean) => {
      const clamped = Math.max(0, Math.min(maxIndex, index));
      indexRef.current = clamped;

      const finish = (finished: boolean) => {
        animatingRef.current = false;
        if (finished && notify) {
          const nextId = modeTabAt(clamped);
          if (nextId !== activeIdRef.current) {
            onChange(nextId);
          }
        }
      };

      if (!animated) {
        tabPosition.setValue(clamped);
        finish(true);
        return;
      }

      animatingRef.current = true;
      runStackSpring(tabPosition, clamped, finish);
    },
    [maxIndex, onChange, tabPosition],
  );

  const setDragFraction = useCallback(
    (dx: number) => {
      if (pagerWidth <= 0) return;
      const idx = indexRef.current;
      let dxClamped = dx;
      if (idx === 0) dxClamped = Math.max(0, dxClamped);
      if (idx === maxIndex) dxClamped = Math.min(0, dxClamped);
      const fraction = idx + dxClamped / pagerWidth;
      tabPosition.setValue(
        Math.max(0, Math.min(maxIndex, fraction)),
      );
    },
    [maxIndex, pagerWidth, tabPosition],
  );

  const commitGesture = useCallback(
    (dx: number, vx: number) => {
      if (pagerWidth <= 0 || animatingRef.current) return;
      const idx = indexRef.current;
      const next = resolveIndex(dx, vx, idx);
      snapToIndex(next, true, true);
    },
    [pagerWidth, snapToIndex],
  );

  useEffect(() => {
    const idx = activeIndex >= 0 ? activeIndex : 0;
    if (animatingRef.current) return;
    if (idx === indexRef.current) {
      tabPosition.setValue(idx);
      return;
    }
    indexRef.current = idx;
    snapToIndex(idx, true, false);
  }, [activeIndex, snapToIndex, tabPosition]);

  const setPagerWidthAndSync = useCallback(
    (w: number) => {
      if (w <= 0) return;
      setPagerWidth(w);
      tabPosition.setValue(indexRef.current);
    },
    [tabPosition],
  );

  const panHandlers: GestureResponderHandlers = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) => {
          if (animatingRef.current || pagerWidth <= 0) return false;
          const { dx, dy } = gesture;
          return (
            Math.abs(dx) >= HORIZONTAL_LOCK_PX &&
            Math.abs(dx) > Math.abs(dy) * HORIZONTAL_DOMINANCE
          );
        },
        onMoveShouldSetPanResponderCapture: (_, gesture) => {
          if (animatingRef.current || pagerWidth <= 0) return false;
          const { dx, dy } = gesture;
          return (
            Math.abs(dx) >= HORIZONTAL_LOCK_PX &&
            Math.abs(dx) > Math.abs(dy) * HORIZONTAL_DOMINANCE
          );
        },
        onPanResponderMove: (_, gesture) => {
          setDragFraction(gesture.dx);
        },
        onPanResponderRelease: (_, gesture) => {
          commitGesture(gesture.dx, gesture.vx);
        },
        onPanResponderTerminate: (_, gesture) => {
          commitGesture(gesture.dx, gesture.vx);
        },
      }).panHandlers,
    [commitGesture, pagerWidth, setDragFraction],
  );

  const translateX =
    pagerWidth > 0
      ? Animated.multiply(tabPosition, -pagerWidth)
      : tabPosition;

  return {
    panHandlers,
    translateX,
    tabPosition,
    pagerWidth,
    setPagerWidth: setPagerWidthAndSync,
    snapToIndex,
  };
}
