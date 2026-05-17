import type { SavedActivity } from './activity';
import type { TrackPoint } from '../utils/geo';

export const NEARBY_THRESHOLD_M = 1000;

/** After leaving a group, live map markers fade out after this grace period. */
export const GROUP_LEAVE_GRACE_MS = 2 * 60 * 1000;

export type GroupMember = {
  userId: string;
  displayName: string;
  joinedAt: number;
  activityId?: string;
  /** Set when the member leaves; map marker hidden after GROUP_LEAVE_GRACE_MS. */
  leftAt?: number;
};

export type GroupSession = {
  id: string;
  inviteCode: string;
  hostUserId: string;
  createdAt: number;
};

export type LiveMemberLocation = {
  userId: string;
  displayName: string;
  latitude: number;
  longitude: number;
  updatedAt: number;
};

export type ParticipantRun = {
  userId: string;
  displayName: string;
  color: string;
  activity: SavedActivity;
};

export type PeerMapMarker = {
  userId: string;
  displayName: string;
  point: TrackPoint;
  color: string;
};

export const PARTICIPANT_COLORS = [
  '#2dd4bf',
  '#f97316',
  '#fb923c',
  '#14b8a6',
  '#a78bfa',
  '#4ade80',
  '#f472b6',
  '#facc15',
];
