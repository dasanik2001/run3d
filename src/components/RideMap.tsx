import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_DEFAULT,
  PROVIDER_GOOGLE,
  type MapView as MapViewType,
} from 'react-native-maps';
import type { PeerMapMarker } from '../types/group';
import type { LatLng } from '../utils/geo';
import { bearingDegrees } from '../utils/geo';
import { colors } from '../theme';
import {
  getGoogleMapProviderProps,
  getMapType,
  MAP_USER_INTERFACE_STYLE,
} from '../utils/mapAppearance';
import { hasAndroidMapsApiKey } from '../utils/mapsConfig';
import { MapUnavailable } from './MapUnavailable';

type Props = {
  start: LatLng;
  destination: LatLng;
  route: LatLng[];
  userLocation: LatLng | null;
  userSpeedMps: number | null;
  peerMarkers: PeerMapMarker[];
  navigating: boolean;
  userMarkerColor?: string;
};

export function RideMap({
  start,
  destination,
  route,
  userLocation,
  userSpeedMps,
  peerMarkers,
  navigating,
  userMarkerColor = colors.mapRouteRide,
}: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapViewType>(null);
  const [followUser, setFollowUser] = useState(true);
  const isAnimatingRef = useRef(false);

  const heading = useMemo(() => {
    if (!userLocation || route.length < 2) return 0;
    let bestIdx = 0;
    let best = Infinity;
    for (let i = 0; i < route.length; i++) {
      const d =
        Math.abs(route[i].latitude - userLocation.latitude) +
        Math.abs(route[i].longitude - userLocation.longitude);
      if (d < best) {
        best = d;
        bestIdx = i;
      }
    }
    const next = route[Math.min(bestIdx + 1, route.length - 1)];
    return bearingDegrees(userLocation, next);
  }, [userLocation, route]);

  const fitRoute = useCallback(() => {
    if (!mapRef.current || route.length < 2) return;
    mapRef.current.fitToCoordinates(
      [start, destination, ...route],
      {
        edgePadding: { top: 120, right: 48, bottom: 200, left: 48 },
        animated: true,
      },
    );
  }, [start, destination, route]);

  useEffect(() => {
    if (!navigating) {
      const t = setTimeout(fitRoute, 400);
      return () => clearTimeout(t);
    }
  }, [navigating, fitRoute]);

  useEffect(() => {
    if (!navigating || !followUser || !userLocation || !mapRef.current) return;

    isAnimatingRef.current = true;
    mapRef.current.animateCamera(
      {
        center: userLocation,
        pitch: 45,
        heading: userSpeedMps != null && userSpeedMps > 1 ? heading : 0,
        ...(Platform.OS === 'ios'
          ? { altitude: 650 }
          : { zoom: 15 }),
      },
      { duration: 800 },
    );
    const id = setTimeout(() => {
      isAnimatingRef.current = false;
    }, 850);
    return () => clearTimeout(id);
  }, [userLocation, navigating, followUser, heading, userSpeedMps]);

  const markMoved = () => {
    if (!isAnimatingRef.current) setFollowUser(false);
  };

  if (!hasAndroidMapsApiKey()) {
    return (
      <View style={styles.container}>
        <MapUnavailable title="Navigation map unavailable" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={{
          latitude: start.latitude,
          longitude: start.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={!navigating}
        showsMyLocationButton={false}
        showsCompass
        rotateEnabled
        pitchEnabled
        onPanDrag={markMoved}
        mapType={getMapType()}
        userInterfaceStyle={MAP_USER_INTERFACE_STYLE}
        {...getGoogleMapProviderProps()}
      >
        {route.length >= 2 && (
          <Polyline
            coordinates={route}
            strokeColor={colors.mapRouteRide}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        )}
        <Marker coordinate={start} pinColor="#22c55e" title="Start" />
        <Marker coordinate={destination} pinColor="#ef4444" title="Destination" />
        {userLocation && navigating && (
          <Marker coordinate={userLocation} anchor={{ x: 0.5, y: 0.5 }}>
            <View
              style={[
                styles.userDotOuter,
                { backgroundColor: `${userMarkerColor}59` },
              ]}
            >
              <View
                style={[styles.userDot, { backgroundColor: userMarkerColor }]}
              />
            </View>
          </Marker>
        )}
        {peerMarkers.map((p) => (
          <Marker
            key={p.userId}
            coordinate={p.point}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.peerWrap}>
              <View style={[styles.peerDot, { backgroundColor: p.color }]} />
              <Text style={styles.peerLabel}>{p.displayName}</Text>
            </View>
          </Marker>
        ))}
      </MapView>
      <View style={styles.mapVignette} pointerEvents="none" />
      {!followUser && userLocation && (
        <Pressable
          style={[styles.recenter, { bottom: 180 + insets.bottom }]}
          onPress={() => setFollowUser(true)}
        >
          <Text style={styles.recenterText}>Recenter</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  mapVignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 20, 23, 0.12)',
    borderTopWidth: 100,
    borderTopColor: 'rgba(7, 20, 23, 0.45)',
  },
  userDotOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.orangeDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.mapRouteRide,
    borderWidth: 2,
    borderColor: '#fff',
  },
  peerWrap: { alignItems: 'center' },
  peerDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#fff',
  },
  peerLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    backgroundColor: 'rgba(11, 30, 34, 0.85)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  recenter: {
    position: 'absolute',
    right: 16,
    bottom: 0,
    backgroundColor: 'rgba(11, 30, 34, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  recenterText: {
    color: colors.text,
    fontWeight: '700',
  },
});
