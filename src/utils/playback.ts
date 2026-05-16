import type { TrackPoint } from './geo';
import { bearingDegrees } from './geo';

export function getPlaybackHeading(
  points: TrackPoint[],
  index: number,
): number {
  if (index <= 0 || points.length < 2) return 0;
  const from = points[Math.max(0, index - 1)];
  const to = points[index];
  return bearingDegrees(from, to);
}
