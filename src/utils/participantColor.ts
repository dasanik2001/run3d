import { PARTICIPANT_COLORS } from '../types/group';

/** Stable color per user — same IDs in a group always get different palette slots. */
export function buildParticipantColorMap(userIds: string[]): Map<string, string> {
  const unique = [...new Set(userIds.filter(Boolean))].sort();
  const map = new Map<string, string>();
  unique.forEach((id, index) => {
    map.set(id, PARTICIPANT_COLORS[index % PARTICIPANT_COLORS.length]);
  });
  return map;
}

export function colorForUserId(
  userId: string,
  contextUserIds: string[] = [],
): string {
  if (contextUserIds.length > 0) {
    return (
      buildParticipantColorMap([...contextUserIds, userId]).get(userId) ??
      PARTICIPANT_COLORS[0]
    );
  }
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) | 0;
  }
  return PARTICIPANT_COLORS[Math.abs(hash) % PARTICIPANT_COLORS.length];
}
