import * as FileSystem from 'expo-file-system/legacy';
import type { ActiveSession, ActivitySummary, SavedActivity } from '../types/activity';
import { DEV_USER_ID } from '../lib/devAuth';
import {
  deleteActivityFromCloud,
  fetchActivitiesFromCloud,
  upsertActivityToCloud,
} from '../services/activitySync';

let storageUserId: string | null = null;

export function setActivityStorageUser(userId: string | null): void {
  storageUserId = userId;
}

export function getActivityStorageUser(): string | null {
  return storageUserId;
}

function requireUserId(): string {
  if (!storageUserId) {
    throw new Error('You must be signed in to access activity data.');
  }
  return storageUserId;
}

function paths() {
  const userId = requireUserId();
  const dir = `${FileSystem.documentDirectory}run3d/users/${userId}/`;
  return {
    dir,
    activities: `${dir}activities.json`,
    active: `${dir}active.json`,
  };
}

async function ensureDir(dir: string): Promise<void> {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

async function readJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return fallback;
    const raw = await FileSystem.readAsStringAsync(path);
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(path: string, data: unknown): Promise<void> {
  const { dir } = paths();
  await ensureDir(dir);
  await FileSystem.writeAsStringAsync(path, JSON.stringify(data));
}

function mergeActivities(
  local: SavedActivity[],
  remote: SavedActivity[],
): SavedActivity[] {
  const map = new Map<string, SavedActivity>();
  for (const a of remote) map.set(a.id, a);
  for (const a of local) map.set(a.id, a);
  return [...map.values()].sort((a, b) => b.endedAt - a.endedAt);
}

export async function syncActivitiesWithCloud(): Promise<void> {
  const userId = requireUserId();
  if (userId === DEV_USER_ID) return;

  const { activities: activitiesPath } = paths();
  try {
    const remote = await fetchActivitiesFromCloud(userId);
    const local = await readJson<SavedActivity[]>(activitiesPath, []);
    const merged = mergeActivities(local, remote);
    await writeJson(activitiesPath, merged);

    for (const activity of merged) {
      try {
        await upsertActivityToCloud(userId, activity);
      } catch (e) {
        console.warn('[Run3D] cloud sync upsert failed', e);
      }
    }
  } catch (e) {
    console.warn('[Run3D] cloud sync failed', e);
  }
}

export async function loadActiveSession(): Promise<ActiveSession | null> {
  const { active } = paths();
  return readJson<ActiveSession | null>(active, null);
}

export async function saveActiveSession(
  session: ActiveSession | null,
): Promise<void> {
  const { active } = paths();
  if (session == null) {
    const info = await FileSystem.getInfoAsync(active);
    if (info.exists) await FileSystem.deleteAsync(active);
    return;
  }
  await writeJson(active, session);
}

export async function listActivitySummaries(): Promise<ActivitySummary[]> {
  const { activities: activitiesPath } = paths();
  const all = await readJson<SavedActivity[]>(activitiesPath, []);
  return all.map(
    ({ id, startedAt, endedAt, distanceM, durationSec, elevationGainM }) => ({
      id,
      startedAt,
      endedAt,
      distanceM,
      durationSec,
      elevationGainM,
    }),
  );
}

export async function loadActivity(id: string): Promise<SavedActivity | null> {
  const { activities: activitiesPath } = paths();
  const all = await readJson<SavedActivity[]>(activitiesPath, []);
  return all.find((a) => a.id === id) ?? null;
}

export async function saveActivity(activity: SavedActivity): Promise<void> {
  const userId = requireUserId();
  const { activities: activitiesPath } = paths();
  const all = await readJson<SavedActivity[]>(activitiesPath, []);
  const next = [activity, ...all.filter((a) => a.id !== activity.id)];
  await writeJson(activitiesPath, next);

  if (userId === DEV_USER_ID) return;

  try {
    await upsertActivityToCloud(userId, activity);
  } catch (e) {
    console.warn('[Run3D] cloud save failed (saved locally)', e);
  }
}

export async function deleteActivity(id: string): Promise<void> {
  const userId = requireUserId();
  const { activities: activitiesPath } = paths();
  const all = await readJson<SavedActivity[]>(activitiesPath, []);
  await writeJson(
    activitiesPath,
    all.filter((a) => a.id !== id),
  );

  if (userId === DEV_USER_ID) return;

  try {
    await deleteActivityFromCloud(userId, id);
  } catch (e) {
    console.warn('[Run3D] cloud delete failed', e);
  }
}

export function getStorageDirectory(): string {
  return paths().dir;
}
