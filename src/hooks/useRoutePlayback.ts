import { useCallback, useEffect, useState } from 'react';
import type { TrackPoint } from '../utils/geo';

const TICK_MS = 80;

type Options = {
  points: TrackPoint[];
  autoPlay?: boolean;
  speed?: number;
};

export function useRoutePlayback({
  points,
  autoPlay = false,
  speed = 1,
}: Options) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);

  const maxIndex = Math.max(0, points.length - 1);

  const reset = useCallback(() => {
    setIndex(0);
    setPlaying(false);
  }, []);

  useEffect(() => {
    reset();
    if (autoPlay && points.length > 1) {
      setPlaying(true);
    }
  }, [points, autoPlay, reset]);

  useEffect(() => {
    if (!playing || points.length < 2) return;

    const id = setInterval(() => {
      setIndex((i) => {
        if (i >= maxIndex) {
          setPlaying(false);
          return maxIndex;
        }
        return i + 1;
      });
    }, TICK_MS / speed);

    return () => clearInterval(id);
  }, [playing, points.length, maxIndex, speed]);

  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && index >= maxIndex) {
        setIndex(0);
      }
      return !p;
    });
  }, [index, maxIndex]);

  const seek = useCallback(
    (next: number) => {
      setIndex(Math.min(maxIndex, Math.max(0, next)));
    },
    [maxIndex],
  );

  const currentPoint = points[index] ?? null;
  const progress = maxIndex > 0 ? index / maxIndex : 0;

  return {
    index,
    maxIndex,
    currentPoint,
    visiblePoints: points.slice(0, index + 1),
    playing,
    progress,
    toggle,
    seek,
    reset,
    setPlaying,
  };
}
