import { useSyncExternalStore } from 'react';
import type { ActiveSession } from '../types/activity';
import { getSession, subscribe } from '../services/recordingSession';

export function useRecordingSession(): ActiveSession | null {
  return useSyncExternalStore(subscribe, getSession, () => null);
}
