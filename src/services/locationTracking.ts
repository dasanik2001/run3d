import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { LOCATION_TASK_NAME } from '../constants';
import { processBackgroundLocations } from './recordingSession';

const FOREGROUND_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 1000,
  distanceInterval: 3,
};

const BACKGROUND_OPTIONS: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 1000,
  distanceInterval: 3,
  showsBackgroundLocationIndicator: true,
  pausesUpdatesAutomatically: false,
  activityType: Location.ActivityType.Fitness,
  foregroundService: {
    notificationTitle: 'Run3D',
    notificationBody: 'Recording your activity in the background',
    notificationColor: '#f97316',
  },
};

type TrackingMode = 'background' | 'foreground' | null;

let trackingMode: TrackingMode = null;
let foregroundSub: Location.LocationSubscription | null = null;

export async function getForegroundPermissionGranted(): Promise<boolean> {
  const fg = await Location.getForegroundPermissionsAsync();
  return fg.status === Location.PermissionStatus.GRANTED;
}

export async function getBackgroundPermissionGranted(): Promise<boolean> {
  const bg = await Location.getBackgroundPermissionsAsync();
  return bg.status === Location.PermissionStatus.GRANTED;
}

export async function requestForegroundPermission(): Promise<boolean> {
  const fg = await Location.requestForegroundPermissionsAsync();
  return fg.status === Location.PermissionStatus.GRANTED;
}

export async function requestBackgroundPermission(): Promise<boolean> {
  const bg = await Location.requestBackgroundPermissionsAsync();
  return bg.status === Location.PermissionStatus.GRANTED;
}

async function startForegroundWatch(): Promise<void> {
  foregroundSub?.remove();
  foregroundSub = await Location.watchPositionAsync(
    FOREGROUND_OPTIONS,
    (loc) => processBackgroundLocations([loc]),
  );
  trackingMode = 'foreground';
}

async function startBackgroundUpdates(): Promise<void> {
  const started = await Location.hasStartedLocationUpdatesAsync(
    LOCATION_TASK_NAME,
  );
  if (!started) {
    await Location.startLocationUpdatesAsync(
      LOCATION_TASK_NAME,
      BACKGROUND_OPTIONS,
    );
  }
  trackingMode = 'background';
}

/** Start GPS — background task when possible, otherwise reliable foreground watch (Expo Go). */
export async function startTracking(): Promise<{
  mode: TrackingMode;
  background: boolean;
}> {
  await stopTracking();

  const taskDefined = TaskManager.isTaskDefined(LOCATION_TASK_NAME);
  const backgroundGranted = await getBackgroundPermissionGranted();

  if (taskDefined && backgroundGranted) {
    try {
      await startBackgroundUpdates();
      return { mode: 'background', background: true };
    } catch (e) {
      console.warn('[Run3D] background tracking unavailable, using foreground', e);
    }
  }

  await startForegroundWatch();
  return { mode: 'foreground', background: false };
}

export async function stopTracking(): Promise<void> {
  if (trackingMode === 'background') {
    try {
      const started = await Location.hasStartedLocationUpdatesAsync(
        LOCATION_TASK_NAME,
      );
      if (started) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      }
    } catch (e) {
      console.warn('[Run3D] stop background tracking', e);
    }
  }

  foregroundSub?.remove();
  foregroundSub = null;
  trackingMode = null;
}

export async function isTrackingActive(): Promise<boolean> {
  if (trackingMode === 'foreground') return foregroundSub != null;
  if (trackingMode === 'background') {
    return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  }
  return false;
}

export function getTrackingMode(): TrackingMode {
  return trackingMode;
}
