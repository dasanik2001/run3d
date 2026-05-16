export type LatLng = {
  latitude: number;
  longitude: number;
};

export type TrackPoint = LatLng & {
  timestamp: number;
  altitude: number | null;
  speed: number | null;
};

const EARTH_RADIUS_M = 6371000;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

export function bearingDegrees(from: LatLng, to: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const dLng = toRad(to.longitude - from.longitude);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatPace(seconds: number, meters: number): string {
  if (meters < 10 || seconds < 1) return '—';
  const secPerKm = seconds / (meters / 1000);
  const m = Math.floor(secPerKm / 60);
  const s = Math.floor(secPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

export function formatSpeed(mps: number | null): string {
  if (mps == null || mps < 0.3) return '—';
  const kmh = mps * 3.6;
  return `${kmh.toFixed(1)} km/h`;
}

/** Skip noisy GPS jumps (Strava-style filtering for MVP). */
export function sliceRouteToIndex(
  points: TrackPoint[],
  index: number,
): TrackPoint[] {
  if (points.length === 0) return [];
  const end = Math.min(Math.max(0, index), points.length - 1);
  return points.slice(0, end + 1);
}

/** Closest point by timestamp for sync during playback */
export function getPointNearTimestamp(
  points: TrackPoint[],
  timestamp: number,
): TrackPoint | null {
  if (points.length === 0) return null;
  let best = points[0];
  let bestDt = Math.abs(points[0].timestamp - timestamp);
  for (const p of points) {
    const dt = Math.abs(p.timestamp - timestamp);
    if (dt < bestDt) {
      best = p;
      bestDt = dt;
    }
  }
  return best;
}

export function shouldAcceptPoint(
  last: TrackPoint | null,
  next: TrackPoint,
  maxAccuracyM = 35,
  maxJumpM = 80,
): boolean {
  if (next.latitude === 0 && next.longitude === 0) return false;
  if (!last) return true;
  const jump = haversineMeters(last, next);
  const dt = (next.timestamp - last.timestamp) / 1000;
  if (dt <= 0) return false;
  if (jump > maxJumpM && dt < 5) return false;
  if (jump < 2 && dt < 2) return false;
  return jump <= maxAccuracyM * 3 || jump / dt < 12;
}
