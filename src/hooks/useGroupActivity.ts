import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  createGroupSession,
  fetchLiveLocations,
  filterNearbyLive,
  getActiveGroupId,
  getGroupSession,
  joinGroupByCode,
  setActiveGroupId,
  setActiveDisplayName,
  clearActiveGroup,
  leaveGroupSession,
} from '../services/groupActivityService';
import type { LiveMemberLocation } from '../types/group';
import type { TrackPoint } from '../utils/geo';
import { NEARBY_THRESHOLD_M } from '../types/group';

export function useGroupActivity(current: TrackPoint | null, isRecording: boolean) {
  const { user } = useAuth();
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [groupId, setGroupId] = useState<string | null>(getActiveGroupId());
  const [nearbyLive, setNearbyLive] = useState<LiveMemberLocation[]>([]);
  const [error, setError] = useState<string | null>(null);

  const displayName =
    user?.email?.split('@')[0] ?? user?.email ?? 'You';

  useEffect(() => {
    setActiveDisplayName(displayName);
  }, [displayName]);

  useEffect(() => {
    setGroupId(getActiveGroupId());
  }, [isRecording]);

  useEffect(() => {
    if (!groupId || !isRecording) {
      setNearbyLive([]);
      return;
    }

    const poll = async () => {
      const locations = await fetchLiveLocations(groupId, user?.id);
      setNearbyLive(filterNearbyLive(current, locations, NEARBY_THRESHOLD_M));
    };

    void poll();
    const id = setInterval(() => void poll(), 2500);
    return () => clearInterval(id);
  }, [groupId, isRecording, current, user?.id]);

  const startInvite = useCallback(async () => {
    if (!user?.id) throw new Error('Sign in to invite others.');
    setError(null);
    const { session, inviteCode: code } = await createGroupSession(
      user.id,
      displayName,
    );
    setGroupId(session.id);
    setInviteCode(code);
    return code;
  }, [user?.id, displayName]);

  const joinInvite = useCallback(
    async (code: string) => {
      if (!user?.id) throw new Error('Sign in to join.');
      setError(null);
      const session = await joinGroupByCode(code, user.id, displayName);
      setGroupId(session.id);
      setInviteCode(session.inviteCode);
      return session.inviteCode;
    },
    [user?.id, displayName],
  );

  const leaveGroup = useCallback(() => {
    const id = groupId ?? getActiveGroupId();
    if (id && user?.id) {
      void leaveGroupSession(id, user.id);
    } else {
      clearActiveGroup();
    }
    setGroupId(null);
    setInviteCode(null);
    setNearbyLive([]);
  }, [groupId, user?.id]);

  return {
    groupId,
    inviteCode,
    nearbyLive,
    error,
    setError,
    startInvite,
    joinInvite,
    leaveGroup,
    refreshGroup: async () => {
      const id = getActiveGroupId();
      setGroupId(id);
      if (id) {
        const s = await getGroupSession(id);
        if (s) setInviteCode(s.inviteCode);
      }
    },
  };
}
