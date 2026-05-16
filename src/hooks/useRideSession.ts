import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveClock } from './useLiveClock';
import * as Location from 'expo-location';
import { fetchDrivingRoute } from '../services/directions';
import {
  fetchLiveLocations,
  publishLiveLocation,
} from '../services/groupActivityService';
import {
  clearGroupRidePlan,
  fetchGroupRidePlan,
  publishGroupDestination,
  publishGroupRideStarted,
} from '../services/groupRidePlanService';
import type { GroupRidePlan, PlaceResult } from '../types/ride';
import type { RidePhase, RideRoute } from '../types/ride';
import type { LatLng, TrackPoint } from '../utils/geo';
import { type PeerMapMarker } from '../types/group';
import {
  buildParticipantColorMap,
  colorForUserId,
} from '../utils/participantColor';
import { haversineMeters } from '../utils/geo';
import { distanceAlongRouteRemaining, etaSeconds } from '../utils/routeProgress';

type Options = {
  userId: string;
  displayName: string;
  groupId: string | null;
};

export function useRideSession({ userId, displayName, groupId }: Options) {
  const [phase, setPhase] = useState<RidePhase>('setup');
  const [start, setStart] = useState<LatLng | null>(null);
  const [destination, setDestination] = useState<PlaceResult | null>(null);
  const [route, setRoute] = useState<RideRoute | null>(null);
  const [userLocation, setUserLocation] = useState<TrackPoint | null>(null);
  const [peerMarkers, setPeerMarkers] = useState<PeerMapMarker[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingM, setRemainingM] = useState(0);
  const [etaSec, setEtaSec] = useState<number | null>(null);
  const [groupPlan, setGroupPlan] = useState<GroupRidePlan | null>(null);

  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const destVersionRef = useRef(0);
  const appliedRideStartRef = useRef<number | null>(null);
  const autoStartingRef = useRef(false);

  const loadCurrentStart = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== Location.PermissionStatus.GRANTED) {
      throw new Error('Location permission is required for rides.');
    }
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const c = loc.coords;
    setStart({
      latitude: c.latitude,
      longitude: c.longitude,
    });
  }, []);

  useEffect(() => {
    void loadCurrentStart().catch((e) => {
      setError(e instanceof Error ? e.message : 'Could not get location.');
    });
  }, [loadCurrentStart]);

  const refreshPeers = useCallback(async () => {
    if (!groupId) return;
    const lives = await fetchLiveLocations(groupId, userId);
    const colorMap = buildParticipantColorMap([
      userId,
      ...lives.map((l) => l.userId),
    ]);
    setPeerMarkers(
      lives.map((l) => ({
        userId: l.userId,
        displayName: l.displayName,
        point: {
          latitude: l.latitude,
          longitude: l.longitude,
          timestamp: l.updatedAt,
          altitude: null,
          speed: null,
        },
        color: colorMap.get(l.userId) ?? colorForUserId(l.userId),
      })),
    );
  }, [groupId, userId]);

  const setDestinationAndSync = useCallback(
    (place: PlaceResult) => {
      const version = Date.now();
      destVersionRef.current = version;
      setDestination(place);
      if (!groupId) return;
      void publishGroupDestination(groupId, place, userId, displayName).then(
        (plan) => {
          destVersionRef.current = plan.updatedAt;
          setGroupPlan(plan);
        },
      );
    },
    [groupId, userId, displayName],
  );

  const startNavigationWatch = useCallback(async () => {
    watchRef.current?.remove();
    watchRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1500,
        distanceInterval: 5,
      },
      (loc) => {
        const c = loc.coords;
        const point: TrackPoint = {
          latitude: c.latitude,
          longitude: c.longitude,
          timestamp: loc.timestamp,
          altitude: c.altitude ?? null,
          speed: c.speed != null && c.speed >= 0 ? c.speed : null,
        };
        setUserLocation(point);
        if (groupId) {
          void publishLiveLocation(groupId, userId, displayName, point);
        }
      },
    );
  }, [groupId, userId, displayName]);

  const beginNavigation = useCallback(
    async (dest?: PlaceResult) => {
      const target = dest ?? destination;
      if (!start || !target) {
        setError('Set start and destination first.');
        return;
      }
      if (!destination || destination.id !== target.id) {
        setDestination(target);
      }
      setLoading(true);
      setError(null);
      try {
        const r = await fetchDrivingRoute(start, {
          latitude: target.latitude,
          longitude: target.longitude,
        });
        setRoute(r);
        setPhase('navigating');
        await startNavigationWatch();

        if (groupId) {
          void publishGroupRideStarted(groupId, userId, displayName);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not start ride.');
      } finally {
        setLoading(false);
      }
    },
    [start, destination, groupId, userId, displayName, startNavigationWatch],
  );

  const beginNavigationRef = useRef(beginNavigation);
  beginNavigationRef.current = beginNavigation;

  useEffect(() => {
    if (!groupId || phase !== 'setup') return;

    const syncPlan = async () => {
      const plan = await fetchGroupRidePlan(groupId);
      if (!plan) {
        setGroupPlan(null);
        return;
      }
      setGroupPlan(plan);

      if (
        plan.destination &&
        plan.updatedAt > destVersionRef.current
      ) {
        destVersionRef.current = plan.updatedAt;
        setDestination(plan.destination);
      }

      if (
        plan.rideStartedAt &&
        plan.rideStartedAt !== appliedRideStartRef.current &&
        plan.startedByUserId !== userId &&
        start &&
        !autoStartingRef.current &&
        !loading
      ) {
        appliedRideStartRef.current = plan.rideStartedAt;
        const dest = plan.destination;
        if (!dest) return;

        autoStartingRef.current = true;
        try {
          await beginNavigationRef.current(dest);
        } finally {
          autoStartingRef.current = false;
        }
      }
    };

    void syncPlan();
    const id = setInterval(() => void syncPlan(), 2000);
    return () => clearInterval(id);
  }, [groupId, phase, start]);

  useEffect(() => {
    if (phase !== 'navigating' || !groupId) return;
    void refreshPeers();
    const id = setInterval(() => void refreshPeers(), 2500);
    return () => clearInterval(id);
  }, [phase, groupId, refreshPeers]);

  const navClockMs = useLiveClock(phase === 'navigating');

  useEffect(() => {
    if (!route || !userLocation || phase !== 'navigating') return;
    const { remainingM: rem } = distanceAlongRouteRemaining(
      route.coordinates,
      userLocation,
    );
    setRemainingM(rem);
    setEtaSec(etaSeconds(rem, userLocation.speed));
  }, [route, userLocation, phase, navClockMs]);

  const endRide = useCallback(() => {
    watchRef.current?.remove();
    watchRef.current = null;
    setPhase('setup');
    setRoute(null);
    setUserLocation(null);
    setPeerMarkers([]);
    setRemainingM(0);
    setEtaSec(null);
    appliedRideStartRef.current = null;
    if (groupId) {
      void clearGroupRidePlan(groupId);
    }
    setGroupPlan(null);
  }, [groupId]);

  useEffect(() => () => watchRef.current?.remove(), []);

  const arrived =
    route != null &&
    userLocation != null &&
    haversineMeters(userLocation, {
      latitude: destination?.latitude ?? 0,
      longitude: destination?.longitude ?? 0,
    }) < 80;

  const isGroupDestination =
    groupId != null &&
    groupPlan != null &&
    destination != null &&
    groupPlan.destination.id === destination.id;

  const waitingForGroupStart =
    isGroupDestination &&
    groupPlan != null &&
    groupPlan.rideStartedAt == null &&
    phase === 'setup';

  const userMarkerColor = useMemo(() => {
    const ids = [userId, ...peerMarkers.map((p) => p.userId)];
    return (
      buildParticipantColorMap(ids).get(userId) ?? colorForUserId(userId)
    );
  }, [userId, peerMarkers]);

  return {
    phase,
    start,
    destination,
    setDestination: setDestinationAndSync,
    route,
    userLocation,
    peerMarkers,
    loading,
    error,
    remainingM,
    etaSec,
    arrived,
    beginNavigation: () => beginNavigation(),
    endRide,
    refreshStart: () => void loadCurrentStart(),
    groupPlan,
    isGroupDestination,
    waitingForGroupStart,
    userMarkerColor,
  };
}
