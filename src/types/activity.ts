import type { TrackPoint } from '../utils/geo';

export type ActivityStatus = 'idle' | 'recording' | 'paused';

export type SavedActivity = {
  id: string;
  startedAt: number;
  endedAt: number;
  points: TrackPoint[];
  distanceM: number;
  durationSec: number;
  elevationGainM: number;
  /** Shared group session id when recording with others */
  groupId?: string;
  userId?: string;
  displayName?: string;
};

export type ActivitySummary = Pick<
  SavedActivity,
  'id' | 'startedAt' | 'endedAt' | 'distanceM' | 'durationSec' | 'elevationGainM'
>;

export type ActiveSession = {
  status: 'recording' | 'paused';
  startedAt: number;
  pausedAccumMs: number;
  pauseStartedAt: number | null;
  points: TrackPoint[];
  distanceM: number;
  elevationGainM: number;
  lastAlt: number | null;
};
