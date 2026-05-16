import type { PeerMapMarker, ParticipantRun } from '../types/group';
import { NEARBY_THRESHOLD_M } from '../types/group';
import { getPointNearTimestamp, haversineMeters, type TrackPoint } from './geo';

export function getNearbyPeerMarkers(
  selectedPoint: TrackPoint | null,
  selectedUserId: string,
  participants: ParticipantRun[],
  thresholdM = NEARBY_THRESHOLD_M,
): PeerMapMarker[] {
  if (!selectedPoint) return [];

  const markers: PeerMapMarker[] = [];

  for (const p of participants) {
    if (p.userId === selectedUserId) continue;
    const peerPoint = getPointNearTimestamp(
      p.activity.points,
      selectedPoint.timestamp,
    );
    if (!peerPoint) continue;
    const dist = haversineMeters(selectedPoint, peerPoint);
    if (dist > thresholdM) continue;
    markers.push({
      userId: p.userId,
      displayName: p.displayName,
      point: peerPoint,
      color: p.color,
    });
  }

  return markers;
}
