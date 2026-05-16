import type * as Location from 'expo-location';
import type { ActiveSession, SavedActivity } from '../types/activity';
import type { TrackPoint } from '../utils/geo';
import { haversineMeters, shouldAcceptPoint } from '../utils/geo';
import * as activityStorage from '../storage/activityStorage';
import {
  getActiveDisplayName,
  getActiveGroupId,
  publishLiveLocation,
  registerGroupActivity,
} from './groupActivityService';

type Listener = () => void;
const listeners = new Set<Listener>();

let session: ActiveSession | null = null;

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(): void {
  listeners.forEach((l) => l());
}

export function getSession(): ActiveSession | null {
  return session;
}

export function getDurationSec(s: ActiveSession, now = Date.now()): number {
  const end =
    s.status === 'paused' && s.pauseStartedAt != null ? s.pauseStartedAt : now;
  return Math.max(0, (end - s.startedAt - s.pausedAccumMs) / 1000);
}

export async function hydrateFromDisk(): Promise<ActiveSession | null> {
  session = await activityStorage.loadActiveSession();
  emit();
  return session;
}

function locationToPoint(loc: Location.LocationObject): TrackPoint {
  const c = loc.coords;
  return {
    latitude: c.latitude,
    longitude: c.longitude,
    timestamp: loc.timestamp,
    altitude: c.altitude ?? null,
    speed: c.speed != null && c.speed >= 0 ? c.speed : null,
  };
}

function appendPoint(
  s: ActiveSession,
  point: TrackPoint,
  accuracy = 40,
): ActiveSession {
  const last = s.points[s.points.length - 1] ?? null;
  if (!shouldAcceptPoint(last, point, accuracy)) return s;

  let distanceM = s.distanceM;
  let elevationGainM = s.elevationGainM;
  let lastAlt = s.lastAlt;

  if (last) {
    distanceM += haversineMeters(last, point);
    if (point.altitude != null && lastAlt != null) {
      const delta = point.altitude - lastAlt;
      if (delta > 0.5) elevationGainM += delta;
    }
  }
  if (point.altitude != null) lastAlt = point.altitude;

  return {
    ...s,
    points: [...s.points, point],
    distanceM,
    elevationGainM,
    lastAlt,
  };
}

export function processBackgroundLocations(
  locations: Location.LocationObject[],
): void {
  if (
    !activityStorage.getActivityStorageUser() ||
    !session ||
    session.status !== 'recording'
  ) {
    return;
  }

  let next = session;
  for (const loc of locations) {
    next = appendPoint(next, locationToPoint(loc), loc.coords.accuracy ?? 40);
  }
  if (next === session) return;

  session = next;
  void activityStorage.saveActiveSession(session);
  emit();

  const groupId = getActiveGroupId();
  const latest = session.points[session.points.length - 1];
  if (groupId && latest) {
    const userId = activityStorage.getActivityStorageUser();
    if (userId) {
      void publishLiveLocation(
        groupId,
        userId,
        getActiveDisplayName(),
        latest,
      );
    }
  }
}

export async function startSession(): Promise<ActiveSession> {
  session = {
    status: 'recording',
    startedAt: Date.now(),
    pausedAccumMs: 0,
    pauseStartedAt: null,
    points: [],
    distanceM: 0,
    elevationGainM: 0,
    lastAlt: null,
  };
  await activityStorage.saveActiveSession(session);
  emit();
  return session;
}

export async function pauseSession(): Promise<void> {
  if (!session || session.status !== 'recording') return;
  session = {
    ...session,
    status: 'paused',
    pauseStartedAt: Date.now(),
  };
  await activityStorage.saveActiveSession(session);
  emit();
}

export async function resumeSession(): Promise<void> {
  if (!session || session.status !== 'paused' || session.pauseStartedAt == null) {
    return;
  }
  session = {
    ...session,
    status: 'recording',
    pausedAccumMs: session.pausedAccumMs + (Date.now() - session.pauseStartedAt),
    pauseStartedAt: null,
  };
  await activityStorage.saveActiveSession(session);
  emit();
}

export type FinishSessionMeta = {
  userId?: string;
  displayName?: string;
  groupId?: string;
};

export async function finishSession(
  meta?: FinishSessionMeta,
): Promise<SavedActivity | null> {
  if (!session) return null;

  let s = session;
  if (s.status === 'paused' && s.pauseStartedAt != null) {
    s = {
      ...s,
      pausedAccumMs: s.pausedAccumMs + (Date.now() - s.pauseStartedAt),
      pauseStartedAt: null,
    };
  }

  const endedAt = Date.now();
  const groupId = meta?.groupId ?? getActiveGroupId() ?? undefined;
  const userId = meta?.userId ?? activityStorage.getActivityStorageUser() ?? undefined;

  const activity: SavedActivity = {
    id: `activity-${s.startedAt}`,
    startedAt: s.startedAt,
    endedAt,
    points: s.points,
    distanceM: s.distanceM,
    durationSec: Math.max(0, (endedAt - s.startedAt - s.pausedAccumMs) / 1000),
    elevationGainM: s.elevationGainM,
    groupId,
    userId,
    displayName: meta?.displayName,
  };

  try {
    await activityStorage.saveActivity(activity);
    if (groupId && userId) {
      await registerGroupActivity(groupId, userId, activity.id);
    }
    return activity;
  } finally {
    session = null;
    await activityStorage.saveActiveSession(null);
    emit();
  }
}

export async function discardSession(): Promise<void> {
  session = null;
  await activityStorage.saveActiveSession(null);
  emit();
}

export function getLatestPoint(): TrackPoint | null {
  if (!session?.points.length) return null;
  return session.points[session.points.length - 1];
}
