import type { LatLng } from '../utils/geo';

export type RidePhase = 'setup' | 'navigating';

export type PlaceResult = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  /** Distance from search origin (current location), when available. */
  distanceM?: number;
};

export type RideRoute = {
  coordinates: LatLng[];
  distanceM: number;
  durationSec: number;
};

/** Shared ride plan for a group (destination + synchronized start). */
export type GroupRidePlan = {
  destination: PlaceResult;
  setByUserId: string;
  setByName: string;
  updatedAt: number;
  rideStartedAt: number | null;
  startedByUserId: string | null;
  startedByName: string | null;
};
