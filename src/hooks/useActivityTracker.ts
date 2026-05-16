import { useCallback, useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useLiveClock } from './useLiveClock';
import { useRecordingSession } from './useRecordingSession';
import * as Location from 'expo-location';
import type { ActivityStatus } from '../types/activity';
import type { SavedActivity } from '../types/activity';
import {
  discardSession,
  finishSession,
  getDurationSec,
  getLatestPoint,
  getSession,
  hydrateFromDisk,
  pauseSession,
  resumeSession,
  startSession,
} from '../services/recordingSession';
import {
  getBackgroundPermissionGranted,
  getForegroundPermissionGranted,
  isTrackingActive,
  requestBackgroundPermission,
  requestForegroundPermission,
  startTracking,
  stopTracking,
} from '../services/locationTracking';
import { getActiveGroupId } from '../services/groupActivityService';
import { getActivityStorageUser } from '../storage/activityStorage';
import type { TrackPoint } from '../utils/geo';

export type ActivityStats = {
  distanceM: number;
  durationSec: number;
  currentSpeedMps: number | null;
  elevationGainM: number;
};

function mapStatus(sessionStatus: 'recording' | 'paused' | undefined): ActivityStatus {
  if (sessionStatus === 'recording') return 'recording';
  if (sessionStatus === 'paused') return 'paused';
  return 'idle';
}

export function useActivityTracker(userMeta?: {
  userId?: string;
  displayName?: string;
}) {
  const session = useRecordingSession();
  const status = mapStatus(session?.status);
  const clockActive = status === 'recording' || status === 'paused';
  const nowMs = useLiveClock(clockActive);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [backgroundGranted, setBackgroundGranted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<SavedActivity | null>(null);
  const [current, setCurrent] = useState<TrackPoint | null>(null);

  const points = session?.points ?? [];

  useEffect(() => {
    void (async () => {
      if (!getActivityStorageUser()) {
        return;
      }

      const restored = await hydrateFromDisk();
      const [fg, bg] = await Promise.all([
        getForegroundPermissionGranted(),
        getBackgroundPermissionGranted(),
      ]);
      setPermissionGranted(fg);
      setBackgroundGranted(bg);

      if (restored?.status === 'recording') {
        try {
          await startTracking();
        } catch (e) {
          console.warn('[Run3D] restore tracking failed', e);
        }
      }
    })();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'active') {
        void hydrateFromDisk();
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!permissionGranted) return;
    void Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }).then((loc) => {
      const c = loc.coords;
      setCurrent({
        latitude: c.latitude,
        longitude: c.longitude,
        timestamp: loc.timestamp,
        altitude: c.altitude ?? null,
        speed: c.speed != null && c.speed >= 0 ? c.speed : null,
      });
    });
  }, [permissionGranted]);

  useEffect(() => {
    const latest = getLatestPoint();
    if (latest) setCurrent(latest);
  }, [points.length, points]);

  const start = useCallback(async () => {
    if (isStarting) return;

    if (!getActivityStorageUser()) {
      setError('Sign in to start recording an activity.');
      return;
    }

    setIsStarting(true);
    setError(null);
    setWarning(null);
    setLastSaved(null);

    try {
      const foreground = await requestForegroundPermission();
      setPermissionGranted(foreground);
      if (!foreground) {
        setError('Location permission is required to track your activity.');
        return;
      }

      await startSession();

      const { background } = await startTracking();
      setBackgroundGranted(await getBackgroundPermissionGranted());

      if (!background) {
        setWarning(
          'Recording with live GPS. Allow “Always” location to keep tracking when the screen is locked.',
        );
        void requestBackgroundPermission().then(async (granted) => {
          setBackgroundGranted(granted);
          if (granted && getSession()?.status === 'recording') {
            try {
              await startTracking();
            } catch {
              /* keep foreground mode */
            }
          }
        });
      }
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not start GPS tracking.';
      setError(message);
      await stopTracking();
      await discardSession();
    } finally {
      setIsStarting(false);
    }
  }, [isStarting]);

  const pause = useCallback(async () => {
    try {
      await pauseSession();
      await stopTracking();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to pause.');
    }
  }, []);

  const resume = useCallback(async () => {
    try {
      await resumeSession();
      await startTracking();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to resume.');
    }
  }, []);

  const stop = useCallback(async () => {
    if (isFinishing) return;
    setIsFinishing(true);
    setError(null);

    try {
      try {
        await stopTracking();
      } catch (e) {
        console.warn('[Run3D] stop tracking failed', e);
      }

      const saved = await finishSession({
        userId: userMeta?.userId ?? getActivityStorageUser() ?? undefined,
        displayName: userMeta?.displayName,
        groupId: getActiveGroupId() ?? undefined,
      });
      if (saved) {
        setLastSaved(saved);
        setWarning(null);
      } else {
        await discardSession();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save activity.');
      try {
        await discardSession();
      } catch {
        /* ignore */
      }
    } finally {
      setIsFinishing(false);
    }
  }, [isFinishing, userMeta?.userId, userMeta?.displayName]);

  const reset = useCallback(async () => {
    try {
      await stopTracking();
      await discardSession();
      setLastSaved(null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to reset.');
    }
  }, []);

  const requestPermission = useCallback(async () => {
    const foreground = await requestForegroundPermission();
    setPermissionGranted(foreground);
    const bg = await requestBackgroundPermission();
    setBackgroundGranted(bg);
    return foreground;
  }, []);

  const durationSec = session ? getDurationSec(session, nowMs) : 0;
  const latest = getLatestPoint();

  const stats: ActivityStats = {
    distanceM: session?.distanceM ?? 0,
    durationSec,
    currentSpeedMps: latest?.speed ?? current?.speed ?? null,
    elevationGainM: session?.elevationGainM ?? 0,
  };

  return {
    status,
    points,
    current,
    stats,
    permissionGranted,
    backgroundGranted,
    isStarting,
    isFinishing,
    error,
    warning,
    lastSaved,
    start,
    pause,
    resume,
    stop,
    reset,
    requestPermission,
  };
}
