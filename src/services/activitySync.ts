import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SavedActivity } from '../types/activity';

type ActivityRow = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string;
  distance_m: number;
  duration_sec: number;
  elevation_gain_m: number;
  points: SavedActivity['points'];
};

function rowToActivity(row: ActivityRow): SavedActivity {
  return {
    id: row.id,
    startedAt: new Date(row.started_at).getTime(),
    endedAt: new Date(row.ended_at).getTime(),
    distanceM: row.distance_m,
    durationSec: row.duration_sec,
    elevationGainM: row.elevation_gain_m,
    points: row.points,
  };
}

function activityToRow(userId: string, activity: SavedActivity): ActivityRow {
  return {
    id: activity.id,
    user_id: userId,
    started_at: new Date(activity.startedAt).toISOString(),
    ended_at: new Date(activity.endedAt).toISOString(),
    distance_m: activity.distanceM,
    duration_sec: activity.durationSec,
    elevation_gain_m: activity.elevationGainM,
    points: activity.points,
  };
}

export async function fetchActivitiesFromCloud(
  userId: string,
): Promise<SavedActivity[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('user_id', userId)
    .order('ended_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as ActivityRow[]).map(rowToActivity);
}

export async function upsertActivityToCloud(
  userId: string,
  activity: SavedActivity,
): Promise<void> {
  if (!isSupabaseConfigured) return;

  const { error } = await supabase
    .from('activities')
    .upsert(activityToRow(userId, activity), { onConflict: 'id' });

  if (error) throw new Error(error.message);
}

export async function deleteActivityFromCloud(
  userId: string,
  activityId: string,
): Promise<void> {
  if (!isSupabaseConfigured) return;

  const { error } = await supabase
    .from('activities')
    .delete()
    .eq('id', activityId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}
