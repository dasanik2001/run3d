import * as FileSystem from 'expo-file-system/legacy';
import type { SavedActivity } from '../types/activity';
import type { GroupMember, GroupSession, LiveMemberLocation } from '../types/group';
import { GROUP_LEAVE_GRACE_MS } from '../types/group';
import { type ParticipantRun } from '../types/group';
import { buildParticipantColorMap } from '../utils/participantColor';
import { haversineMeters, type TrackPoint } from '../utils/geo';
import { NEARBY_THRESHOLD_M } from '../types/group';
import { getActivityStorageUser } from '../storage/activityStorage';
import { loadActivity, listActivitySummaries } from '../storage/activityStorage';
import * as groupSync from './groupSync';

const GROUPS_DIR = `${FileSystem.documentDirectory}run3d/groups/`;

let activeGroupId: string | null = null;
let activeDisplayName = 'Runner';

export function setActiveDisplayName(name: string): void {
  activeDisplayName = name;
}

export function getActiveDisplayName(): string {
  return activeDisplayName;
}

export function getActiveGroupId(): string | null {
  return activeGroupId;
}

export function setActiveGroupId(groupId: string | null): void {
  activeGroupId = groupId;
}

function randomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/** Strip spaces/dashes and uppercase so pasted codes still match. */
export function normalizeInviteCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

async function cacheGroupLocally(
  session: GroupSession,
  members: GroupMember[],
): Promise<void> {
  await ensureGroupsDir();
  const codeKey = normalizeInviteCode(session.inviteCode);
  await writeJson(groupPath(session.id, 'session.json'), session);
  await writeJson(groupPath(session.id, 'members.json'), members);
  await writeJson(`${GROUPS_DIR}code-${codeKey}.json`, { groupId: session.id });
}

async function ensureGroupsDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(GROUPS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(GROUPS_DIR, { intermediates: true });
  }
}

function groupPath(groupId: string, file: string): string {
  return `${GROUPS_DIR}${groupId}/${file}`;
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

export async function createGroupSession(
  hostUserId: string,
  hostDisplayName: string,
): Promise<{ session: GroupSession; inviteCode: string }> {
  await ensureGroupsDir();
  const inviteCode = randomCode();
  const session: GroupSession = {
    id: `group-${Date.now()}`,
    inviteCode,
    hostUserId,
    createdAt: Date.now(),
  };
  const member: GroupMember = {
    userId: hostUserId,
    displayName: hostDisplayName,
    joinedAt: Date.now(),
  };

  await cacheGroupLocally(session, [member]);

  setActiveGroupId(session.id);
  try {
    await groupSync.pushGroupToCloud(session, [member]);
  } catch (e) {
    console.warn('[Run3D] group cloud create failed', e);
  }
  return { session, inviteCode };
}

async function loadLocalGroupByCode(
  normalized: string,
): Promise<{ session: GroupSession; members: GroupMember[] } | null> {
  const link = await readJson<{ groupId: string } | null>(
    `${GROUPS_DIR}code-${normalized}.json`,
    null,
  );
  if (!link?.groupId) return null;

  const session = await readJson<GroupSession | null>(
    groupPath(link.groupId, 'session.json'),
    null,
  );
  if (!session) return null;

  const members = await readJson<GroupMember[]>(
    groupPath(link.groupId, 'members.json'),
    [],
  );
  return { session, members };
}

export async function joinGroupByCode(
  code: string,
  userId: string,
  displayName: string,
): Promise<GroupSession> {
  const normalized = normalizeInviteCode(code);
  if (normalized.length < 4) {
    throw new Error('Enter a valid invite code (6 characters).');
  }

  let resolved = await loadLocalGroupByCode(normalized);

  if (!resolved) {
    const fromCloud = await groupSync.resolveInviteCodeFromCloud(
      normalized,
      userId,
      displayName,
    );
    if (fromCloud) {
      await cacheGroupLocally(fromCloud.session, fromCloud.members);
      resolved = fromCloud;
    }
  }

  if (!resolved) {
    throw new Error(
      'Invite code not found. Confirm the code with your friend, or use the same sign-in (not Dev login) on both phones.',
    );
  }

  const { session, members } = resolved;

  const existing = members.find((m) => m.userId === userId);
  if (existing) {
    const rejoined = members.map((m) =>
      m.userId === userId
        ? {
            ...m,
            displayName,
            joinedAt: Date.now(),
            leftAt: undefined,
          }
        : m,
    );
    await cacheGroupLocally(session, rejoined);
    setActiveGroupId(session.id);
    try {
      await groupSync.pushGroupToCloud(session, rejoined);
    } catch (e) {
      console.warn('[Run3D] group cloud rejoin sync failed', e);
    }
    return session;
  }

  const nextMember: GroupMember = {
    userId,
    displayName,
    joinedAt: Date.now(),
  };
  const next = [...members, nextMember];
  await cacheGroupLocally(session, next);

  setActiveGroupId(session.id);
  try {
    await groupSync.pushGroupToCloud(session, next);
  } catch (e) {
    console.warn('[Run3D] group cloud join sync failed', e);
  }
  return session;
}

export async function getGroupSession(
  groupId: string,
): Promise<GroupSession | null> {
  return readJson<GroupSession | null>(groupPath(groupId, 'session.json'), null);
}

export async function getGroupMembers(groupId: string): Promise<GroupMember[]> {
  const local = await readJson<GroupMember[]>(
    groupPath(groupId, 'members.json'),
    [],
  );
  if (local.length > 0) return local;
  return groupSync.fetchMembersFromCloud(groupId);
}

export async function publishLiveLocation(
  groupId: string,
  userId: string,
  displayName: string,
  point: TrackPoint,
): Promise<void> {
  const loc: LiveMemberLocation = {
    userId,
    displayName,
    latitude: point.latitude,
    longitude: point.longitude,
    updatedAt: Date.now(),
  };
  await writeJson(groupPath(groupId, `live-${userId}.json`), loc);
  void groupSync.publishLiveToCloud(groupId, loc);
}

function shouldShowLiveLocation(
  member: GroupMember | undefined,
  now = Date.now(),
): boolean {
  if (!member) return false;
  if (member.leftAt == null) return true;
  return now - member.leftAt < GROUP_LEAVE_GRACE_MS;
}

async function collectLiveLocationsRaw(
  groupId: string,
): Promise<LiveMemberLocation[]> {
  const cloud = await groupSync.fetchLiveFromCloud(groupId);
  if (cloud.length > 0) return cloud;

  const members = await getGroupMembers(groupId);
  const out: LiveMemberLocation[] = [];
  for (const m of members) {
    const loc = await readJson<LiveMemberLocation | null>(
      groupPath(groupId, `live-${m.userId}.json`),
      null,
    );
    if (loc) out.push(loc);
  }
  return out;
}

export async function fetchLiveLocations(
  groupId: string,
  excludeUserId?: string,
): Promise<LiveMemberLocation[]> {
  const members = await getGroupMembers(groupId);
  const memberById = new Map(members.map((m) => [m.userId, m]));
  const now = Date.now();

  const lives = await collectLiveLocationsRaw(groupId);

  return lives.filter((loc) => {
    if (excludeUserId && loc.userId === excludeUserId) return false;
    return shouldShowLiveLocation(memberById.get(loc.userId), now);
  });
}

/** Mark a member as left; their map marker disappears after GROUP_LEAVE_GRACE_MS. */
export async function leaveGroupSession(
  groupId: string,
  userId: string,
): Promise<void> {
  const session = await getGroupSession(groupId);
  if (!session) {
    if (getActiveGroupId() === groupId) clearActiveGroup();
    return;
  }

  const members = await getGroupMembers(groupId);
  const leftAt = Date.now();
  const next = members.map((m) =>
    m.userId === userId ? { ...m, leftAt } : m,
  );
  await cacheGroupLocally(session, next);
  await groupSync.markMemberLeftInCloud(groupId, userId, leftAt);

  if (getActiveGroupId() === groupId) {
    clearActiveGroup();
  }
}

export function filterNearbyLive(
  current: TrackPoint | null,
  locations: LiveMemberLocation[],
  thresholdM = NEARBY_THRESHOLD_M,
): LiveMemberLocation[] {
  if (!current) return [];
  return locations.filter(
    (l) =>
      haversineMeters(current, {
        latitude: l.latitude,
        longitude: l.longitude,
      }) <= thresholdM,
  );
}

type GroupActivityRef = { userId: string; activityId: string };

export async function registerGroupActivity(
  groupId: string,
  userId: string,
  activityId: string,
): Promise<void> {
  const path = groupPath(groupId, 'activity-index.json');
  const list = await readJson<GroupActivityRef[]>(path, []);
  const next = [
    { userId, activityId },
    ...list.filter((e) => e.userId !== userId),
  ];
  await writeJson(path, next);

  const members = await getGroupMembers(groupId);
  const updated = members.map((m) =>
    m.userId === userId ? { ...m, activityId } : m,
  );
  await writeJson(groupPath(groupId, 'members.json'), updated);
}

export async function loadParticipantRuns(
  groupId: string,
): Promise<ParticipantRun[]> {
  const members = await getGroupMembers(groupId);
  const index = await readJson<GroupActivityRef[]>(
    groupPath(groupId, 'activity-index.json'),
    [],
  );
  const runs: ParticipantRun[] = [];
  const memberIds = members.map((m) => m.userId);
  const colorMap = buildParticipantColorMap(memberIds);

  for (const member of members) {
    const ref =
      index.find((e) => e.userId === member.userId) ??
      (member.activityId
        ? { userId: member.userId, activityId: member.activityId }
        : null);

    let activity: SavedActivity | null = null;
    if (ref) {
      activity = await loadActivity(ref.activityId);
    }

    if (!activity) {
      for (const s of await listActivitySummaries()) {
        const a = await loadActivity(s.id);
        if (a?.groupId === groupId && a.userId === member.userId) {
          activity = a;
          break;
        }
      }
    }

    if (activity) {
      runs.push({
        userId: member.userId,
        displayName: member.displayName,
        color: colorMap.get(member.userId) ?? '#2dd4bf',
        activity,
      });
    }
  }

  if (runs.length === 0) {
    const fallbackIds: string[] = [];
    for (const s of await listActivitySummaries()) {
      const a = await loadActivity(s.id);
      if (a?.groupId === groupId) {
        fallbackIds.push(a.userId ?? 'unknown');
      }
    }
    const fallbackColors = buildParticipantColorMap(fallbackIds);
    for (const s of await listActivitySummaries()) {
      const a = await loadActivity(s.id);
      if (a?.groupId === groupId) {
        const uid = a.userId ?? 'unknown';
        runs.push({
          userId: uid,
          displayName: a.displayName ?? 'Runner',
          color: fallbackColors.get(uid) ?? '#2dd4bf',
          activity: a,
        });
      }
    }
  }

  return runs.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function linkActivityToGroup(
  groupId: string,
  userId: string,
  activityId: string,
): Promise<void> {
  const members = await getGroupMembers(groupId);
  const next = members.map((m) =>
    m.userId === userId ? { ...m, activityId } : m,
  );
  await writeJson(groupPath(groupId, 'members.json'), next);
  const session = await getGroupSession(groupId);
  if (session) void groupSync.pushGroupToCloud(session, next);
}

export function getInviteCodeFromSession(session: GroupSession): string {
  return session.inviteCode;
}

export function clearActiveGroup(): void {
  setActiveGroupId(null);
}

export function requireUserForGroup(): string {
  const id = getActivityStorageUser();
  if (!id) throw new Error('Sign in required.');
  return id;
}
