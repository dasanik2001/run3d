import { Animated, Dimensions, Easing } from 'react-native';

export const SCREEN_WIDTH = Dimensions.get('window').width;

export const STACK_SPRING = {
  damping: 26,
  stiffness: 260,
  mass: 0.85,
  useNativeDriver: true as const,
};

export const STACK_TIMING_MS = 280;

export function runStackSpring(
  value: Animated.Value,
  toValue: number,
  onEnd?: (finished: boolean) => void,
) {
  Animated.spring(value, {
    ...STACK_SPRING,
    toValue,
  }).start(({ finished }) => onEnd?.(finished ?? false));
}

export function runStackTiming(
  value: Animated.Value,
  toValue: number,
  onEnd?: (finished: boolean) => void,
) {
  Animated.timing(value, {
    toValue,
    duration: STACK_TIMING_MS,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
  }).start(({ finished }) => onEnd?.(finished ?? false));
}

export type StackPopControls = {
  onGestureMove: (dx: number) => void;
  onGestureEnd: (dx: number, vx: number) => void;
};
