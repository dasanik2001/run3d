import type { LatLng } from './geo';
import { haversineMeters } from './geo';

export function distanceAlongRouteRemaining(
  route: LatLng[],
  user: LatLng,
): { remainingM: number; closestIndex: number } {
  if (route.length < 2) return { remainingM: 0, closestIndex: 0 };

  let closestIndex = 0;
  let minDist = Infinity;

  for (let i = 0; i < route.length; i++) {
    const d = haversineMeters(user, route[i]);
    if (d < minDist) {
      minDist = d;
      closestIndex = i;
    }
  }

  let remainingM = 0;
  for (let i = closestIndex; i < route.length - 1; i++) {
    remainingM += haversineMeters(route[i], route[i + 1]);
  }

  return { remainingM, closestIndex };
}

export function etaSeconds(remainingM: number, speedMps: number | null): number | null {
  if (remainingM < 5) return 0;
  const speed = speedMps != null && speedMps > 0.5 ? speedMps : 4;
  return remainingM / speed;
}
