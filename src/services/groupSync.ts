import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEV_USER_ID } from '../lib/devAuth';
import type { GroupMember, GroupSession, LiveMemberLocation } from '../types/group';
import type { GroupRidePlan } from '../types/ride';

/** Best-effort cloud sync; local files are cached after cloud join */

let ridePlanTableMissingLogged = false;

function isCloudUserId(userId: string): boolean {
  return userId !== DEV_USER_ID;
}

function isMissingRidePlanTable(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('group_ride_plans') &&
    (lower.includes('schema cache') ||
      lower.includes('does not exist') ||
      lower.includes('could not find the table'))
  );
}

function logRidePlanTableHint(message: string): void {
  if (ridePlanTableMissingLogged) return;
  ridePlanTableMissingLogged = true;
  console.warn(
    '[Run3D] group_ride_plans table missing — run supabase/schema-groups-ride-plan.sql in Supabase SQL Editor. Local group ride sync still works on this device.',
    message,
  );
}

/** Each client may only write its own membership row (RLS). Host writes the session. */
export async function pushGroupToCloud(
  session: GroupSession,
  members: GroupMember[],
): Promise<void> {
  if (!isSupabaseConfigured || !isCloudUserId(session.hostUserId)) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id || !isCloudUserId(user.id)) return;

  const self = members.find((m) => m.userId === user.id);
  if (!self) return;

  try {
    if (user.id === session.hostUserId) {
      await supabase.from('group_sessions').upsert({
        id: session.id,
        invite_code: session.inviteCode,
        host_user_id: session.hostUserId,
        created_at: new Date(session.createdAt).toISOString(),
      });
    }

    const { error } = await supabase.from('group_members').upsert(
      {
        group_id: session.id,
        user_id: self.userId,
        display_name: self.displayName,
        activity_id: self.activityId ?? null,
        joined_at: new Date(self.joinedAt).toISOString(),
        left_at: null,
      },
      { onConflict: 'group_id,user_id' },
    );

    if (error) {
      console.warn('[Run3D] group member cloud sync failed', error.message);
    }
  } catch (e) {
    console.warn('[Run3D] group cloud push failed', e);
  }
}

function mapMemberRow(row: Record<string, unknown>): GroupMember {
  return {
    userId: row.user_id as string,
    displayName: row.display_name as string,
    joinedAt: new Date(row.joined_at as string).getTime(),
    activityId: (row.activity_id as string) ?? undefined,
    leftAt: row.left_at
      ? new Date(row.left_at as string).getTime()
      : undefined,
  };
}

export async function fetchMembersFromCloud(
  groupId: string,
): Promise<GroupMember[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const { data, error } = await supabase
      .from('group_members')
      .select('*')
      .eq('group_id', groupId);
    if (error || !data) return [];
    return data.map((row) => mapMemberRow(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

async function insertOwnMembership(
  groupId: string,
  userId: string,
  displayName: string,
): Promise<void> {
  const { error } = await supabase.from('group_members').insert({
    group_id: groupId,
    user_id: userId,
    display_name: displayName,
    joined_at: new Date().toISOString(),
    left_at: null,
  });

  if (!error) return;

  // Already joined (unique constraint) — treat as success
  if (error.code === '23505') return;

  throw new Error(error.message);
}

/** Look up a group by invite code and add the joining user (cross-device join). */
export async function resolveInviteCodeFromCloud(
  inviteCode: string,
  userId: string,
  displayName: string,
): Promise<{ session: GroupSession; members: GroupMember[] } | null> {
  if (!isSupabaseConfigured || !isCloudUserId(userId)) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id || user.id !== userId) {
    console.warn('[Run3D] join requires an active Supabase session');
    return null;
  }

  try {
    const { data: row, error } = await supabase
      .from('group_sessions')
      .select('id, invite_code, host_user_id, created_at')
      .eq('invite_code', inviteCode)
      .maybeSingle();

    if (error || !row) {
      if (error) console.warn('[Run3D] invite lookup failed', error.message);
      return null;
    }

    const session: GroupSession = {
      id: row.id as string,
      inviteCode: row.invite_code as string,
      hostUserId: row.host_user_id as string,
      createdAt: new Date(row.created_at as string).getTime(),
    };

    await insertOwnMembership(session.id, userId, displayName);

    const members = await fetchMembersFromCloud(session.id);
    if (!members.some((m) => m.userId === userId)) {
      members.push({
        userId,
        displayName,
        joinedAt: Date.now(),
      });
    }

    return { session, members };
  } catch (e) {
    if (e instanceof Error && e.message.includes('policy')) {
      throw new Error(
        'Could not join group. Run supabase/schema-groups-fix-rls.sql in your Supabase project.',
      );
    }
    console.warn('[Run3D] resolve invite failed', e);
    return null;
  }
}

export async function publishLiveToCloud(
  groupId: string,
  loc: LiveMemberLocation,
): Promise<void> {
  if (!isSupabaseConfigured || loc.userId === DEV_USER_ID) return;

  try {
    await supabase.from('group_live_locations').upsert({
      group_id: groupId,
      user_id: loc.userId,
      display_name: loc.displayName,
      latitude: loc.latitude,
      longitude: loc.longitude,
      updated_at: new Date(loc.updatedAt).toISOString(),
    });
  } catch (e) {
    console.warn('[Run3D] live location push failed', e);
  }
}

export async function markMemberLeftInCloud(
  groupId: string,
  userId: string,
  leftAt: number,
): Promise<void> {
  if (!isSupabaseConfigured || !isCloudUserId(userId)) return;

  try {
    const { error } = await supabase
      .from('group_members')
      .update({ left_at: new Date(leftAt).toISOString() })
      .eq('group_id', groupId)
      .eq('user_id', userId);

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('left_at') && lower.includes('column')) {
        console.warn(
          '[Run3D] group_members.left_at missing — run supabase/schema-group-member-left.sql',
        );
      } else {
        console.warn('[Run3D] mark member left failed', error.message);
      }
    }
  } catch (e) {
    console.warn('[Run3D] mark member left failed', e);
  }
}

export async function fetchLiveFromCloud(
  groupId: string,
): Promise<LiveMemberLocation[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const { data, error } = await supabase
      .from('group_live_locations')
      .select('*')
      .eq('group_id', groupId);
    if (error || !data) return [];
    return data.map((row) => ({
      userId: row.user_id as string,
      displayName: (row.display_name as string) ?? 'Runner',
      latitude: row.latitude as number,
      longitude: row.longitude as number,
      updatedAt: new Date(row.updated_at as string).getTime(),
    }));
  } catch {
    return [];
  }
}

function mapRidePlanRow(row: Record<string, unknown>): GroupRidePlan {
  return {
    destination: {
      id: row.destination_id as string,
      name: row.destination_name as string,
      latitude: row.destination_lat as number,
      longitude: row.destination_lng as number,
    },
    setByUserId: row.set_by_user_id as string,
    setByName: row.set_by_name as string,
    updatedAt: new Date(row.updated_at as string).getTime(),
    rideStartedAt: row.ride_started_at
      ? new Date(row.ride_started_at as string).getTime()
      : null,
    startedByUserId: (row.started_by_user_id as string) ?? null,
    startedByName: (row.started_by_name as string) ?? null,
  };
}

export async function fetchRidePlanFromCloud(
  groupId: string,
): Promise<GroupRidePlan | null> {
  if (!isSupabaseConfigured) return null;

  try {
    const { data, error } = await supabase
      .from('group_ride_plans')
      .select('*')
      .eq('group_id', groupId)
      .maybeSingle();
    if (error) {
      if (isMissingRidePlanTable(error.message)) {
        logRidePlanTableHint(error.message);
      }
      return null;
    }
    if (!data) return null;
    return mapRidePlanRow(data as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function publishRidePlanToCloud(
  groupId: string,
  plan: GroupRidePlan,
): Promise<void> {
  if (!isSupabaseConfigured) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id || !isCloudUserId(user.id)) return;

  try {
    const { error } = await supabase.from('group_ride_plans').upsert({
      group_id: groupId,
      destination_id: plan.destination.id,
      destination_name: plan.destination.name,
      destination_lat: plan.destination.latitude,
      destination_lng: plan.destination.longitude,
      set_by_user_id: plan.setByUserId,
      set_by_name: plan.setByName,
      updated_at: new Date(plan.updatedAt).toISOString(),
      ride_started_at: plan.rideStartedAt
        ? new Date(plan.rideStartedAt).toISOString()
        : null,
      started_by_user_id: plan.startedByUserId,
      started_by_name: plan.startedByName,
    });
    if (error) {
      if (isMissingRidePlanTable(error.message)) {
        logRidePlanTableHint(error.message);
      } else {
        console.warn('[Run3D] ride plan cloud sync failed', error.message);
      }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (isMissingRidePlanTable(msg)) {
      logRidePlanTableHint(msg);
    } else {
      console.warn('[Run3D] ride plan cloud push failed', e);
    }
  }
}

export async function clearRidePlanFromCloud(groupId: string): Promise<void> {
  if (!isSupabaseConfigured) return;

  try {
    await supabase.from('group_ride_plans').delete().eq('group_id', groupId);
  } catch {
    /* ignore */
  }
}
