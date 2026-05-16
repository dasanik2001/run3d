import type { TrackPoint } from './geo';

export function pointsToSvgPolyline(
  points: TrackPoint[],
  width: number,
  height: number,
  padding = 28,
): string {
  if (points.length < 2) return '';

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const p of points) {
    minLat = Math.min(minLat, p.latitude);
    maxLat = Math.max(maxLat, p.latitude);
    minLng = Math.min(minLng, p.longitude);
    maxLng = Math.max(maxLng, p.longitude);
  }

  const latSpan = Math.max(maxLat - minLat, 1e-6);
  const lngSpan = Math.max(maxLng - minLng, 1e-6);
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;

  return points
    .map((p) => {
      const x = padding + ((p.longitude - minLng) / lngSpan) * innerW;
      const y = padding + innerH - ((p.latitude - minLat) / latSpan) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}
