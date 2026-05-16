import * as FileSystem from 'expo-file-system/legacy';
import type { GroupRidePlan } from '../types/ride';
import type { PlaceResult } from '../types/ride';
import * as groupSync from './groupSync';

const GROUPS_DIR = `${FileSystem.documentDirectory}run3d/groups/`;

function ridePlanPath(groupId: string): string {
  return `${GROUPS_DIR}${groupId}/ride-plan.json`;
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
  const dir = path.substring(0, path.lastIndexOf('/'));
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
  await FileSystem.writeAsStringAsync(path, JSON.stringify(data));
}

export async function fetchGroupRidePlan(
  groupId: string,
): Promise<GroupRidePlan | null> {
  const cloud = await groupSync.fetchRidePlanFromCloud(groupId);
  if (cloud) {
    await writeJson(ridePlanPath(groupId), cloud);
    return cloud;
  }
  return readJson<GroupRidePlan | null>(ridePlanPath(groupId), null);
}

export async function publishGroupDestination(
  groupId: string,
  destination: PlaceResult,
  userId: string,
  displayName: string,
): Promise<GroupRidePlan> {
  const existing = await fetchGroupRidePlan(groupId);
  const plan: GroupRidePlan = {
    destination,
    setByUserId: userId,
    setByName: displayName,
    updatedAt: Date.now(),
    rideStartedAt: existing?.rideStartedAt ?? null,
    startedByUserId: existing?.startedByUserId ?? null,
    startedByName: existing?.startedByName ?? null,
  };
  await writeJson(ridePlanPath(groupId), plan);
  void groupSync.publishRidePlanToCloud(groupId, plan);
  return plan;
}

export async function publishGroupRideStarted(
  groupId: string,
  userId: string,
  displayName: string,
): Promise<void> {
  const existing = await fetchGroupRidePlan(groupId);
  if (!existing?.destination) return;

  const plan: GroupRidePlan = {
    ...existing,
    rideStartedAt: Date.now(),
    startedByUserId: userId,
    startedByName: displayName,
  };
  await writeJson(ridePlanPath(groupId), plan);
  void groupSync.publishRidePlanToCloud(groupId, plan);
}

export async function clearGroupRidePlan(groupId: string): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(ridePlanPath(groupId));
    if (info.exists) {
      await FileSystem.deleteAsync(ridePlanPath(groupId), { idempotent: true });
    }
  } catch {
    /* ignore */
  }
  void groupSync.clearRidePlanFromCloud(groupId);
}
