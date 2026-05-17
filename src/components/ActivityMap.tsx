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
import type { ActivityStatus } from '../types/activity';
import type { PeerMapMarker } from '../types/group';
import type { TrackPoint } from '../utils/geo';
import { bearingDegrees } from '../utils/geo';
import { getPlaybackHeading } from '../utils/playback';
import { colors } from '../theme';
import {
  getGoogleMapProviderProps,
  getMapType,
  MAP_USER_INTERFACE_STYLE,
} from '../utils/mapAppearance';
import { hasAndroidMapsApiKey } from '../utils/mapsConfig';
import { MapUnavailable } from './MapUnavailable';

const CAMERA_PITCH = 58;
const CAMERA_ALTITUDE_IOS = 420;
const CAMERA_ZOOM_ANDROID = 17;
type Props = {
  points: TrackPoint[];
  current: TrackPoint | null;
  status: ActivityStatus;
  routeColor?: string;
  /** Animated history playback — camera follows playback point */
  playback?: {
    active: boolean;
    playbackPoint: TrackPoint | null;
    playbackIndex: number;
    allPoints: TrackPoint[];
  };
  peerMarkers?: PeerMapMarker[];
};

export function ActivityMap({
  points,
  current,
  status,
  routeColor = colors.mapRoute,
  playback,
  peerMarkers = [],
}: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapViewType>(null);
  const isAnimatingRef = useRef(false);
  const [followUser, setFollowUser] = useState(true);
  const isRecording = status === 'recording';
  const followCamera = status === 'recording' || status === 'paused';
  const isPlayback = playback?.active ?? false;

  const markMapMoved = useCallback(() => {
    if (isAnimatingRef.current || isPlayback) return;
    setFollowUser(false);
  }, [isPlayback]);

  const routeCoords = useMemo(
    () =>
      points.map((p) => ({
        latitude: p.latitude,
        longitude: p.longitude,
      })),
    [points],
  );

  const heading = useMemo(() => {
    if (isPlayback && playback?.allPoints && playback.playbackIndex > 0) {
      return getPlaybackHeading(playback.allPoints, playback.playbackIndex);
    }
    if (points.length >= 2) {
      const a = points[points.length - 2];
      const b = points[points.length - 1];
      return bearingDegrees(a, b);
    }
    return 0;
  }, [points, isPlayback, playback]);

  const cameraAnchor = isPlayback
    ? playback?.playbackPoint
    : current;

  const buildCamera = useCallback(
    (anchor: TrackPoint) => ({
      center: {
        latitude: anchor.latitude,
        longitude: anchor.longitude,
      },
      pitch: isPlayback || followCamera ? CAMERA_PITCH : 45,
      heading:
        (isPlayback && (playback?.playbackIndex ?? 0) > 0) ||
        (followCamera && points.length >= 2)
          ? heading
          : 0,
      ...(Platform.OS === 'ios'
        ? { altitude: CAMERA_ALTITUDE_IOS }
        : { zoom: CAMERA_ZOOM_ANDROID }),
    }),
    [followCamera, heading, points.length, isPlayback, playback],
  );

  const recenter = useCallback(() => {
    if (!cameraAnchor || !mapRef.current) return;
    setFollowUser(true);
    isAnimatingRef.current = true;
    mapRef.current.animateCamera(buildCamera(cameraAnchor), { duration: 500 });
    setTimeout(() => {
      isAnimatingRef.current = false;
    }, 550);
  }, [cameraAnchor, buildCamera]);

  const initialRegion = useMemo(() => {
    const anchor = cameraAnchor ?? points[0];
    if (!anchor) {
      return {
        latitude: 37.7749,
        longitude: -122.4194,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
    }
    return {
      latitude: anchor.latitude,
      longitude: anchor.longitude,
      latitudeDelta: 0.008,
      longitudeDelta: 0.008,
    };
  }, [cameraAnchor, points]);

  useEffect(() => {
    if (!isPlayback) setFollowUser(true);
  }, [status, isPlayback]);

  useEffect(() => {
    const follow = isPlayback || (followUser && !isPlayback);
    if (!follow || !cameraAnchor || !mapRef.current) return;

    isAnimatingRef.current = true;
    mapRef.current.animateCamera(buildCamera(cameraAnchor), {
      duration: isPlayback ? 280 : 600,
    });
    const id = setTimeout(() => {
      isAnimatingRef.current = false;
    }, isPlayback ? 320 : 650);
    return () => clearTimeout(id);
  }, [cameraAnchor, heading, followUser, buildCamera, isPlayback, playback?.playbackIndex]);

  if (!hasAndroidMapsApiKey()) {
    return (
      <View style={styles.container}>
        <MapUnavailable />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={initialRegion}
        showsUserLocation={
          !isPlayback && (status === 'idle' || status === 'paused')
        }
        showsMyLocationButton={false}
        showsCompass
        rotateEnabled
        pitchEnabled
        mapType={getMapType()}
        userInterfaceStyle={MAP_USER_INTERFACE_STYLE}
        {...getGoogleMapProviderProps()}
        onPanDrag={markMapMoved}
        onRegionChangeComplete={(_region, details) => {
          if (details?.isGesture) markMapMoved();
        }}
      >
        {routeCoords.length >= 2 && (
          <Polyline
            coordinates={routeCoords}
            strokeColor={routeColor}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        )}
        {isPlayback && playback?.playbackPoint && (
          <Marker
            coordinate={playback.playbackPoint}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <View style={styles.dotOuter}>
              <View style={[styles.dotInner, { backgroundColor: routeColor }]} />
            </View>
          </Marker>
        )}
        {current && isRecording && !isPlayback && (
          <Marker
            coordinate={current}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <View
              style={[
                styles.dotOuter,
                { backgroundColor: `${routeColor}59` },
              ]}
            >
              <View style={[styles.dotInner, { backgroundColor: routeColor }]} />
            </View>
          </Marker>
        )}
        {peerMarkers.map((peer) => (
          <Marker
            key={peer.userId}
            coordinate={peer.point}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <View style={styles.peerMarker}>
              <View style={[styles.peerDot, { backgroundColor: peer.color }]} />
              <Text style={styles.peerLabel}>{peer.displayName}</Text>
            </View>
          </Marker>
        ))}
      </MapView>
      <View style={styles.vignette} pointerEvents="none" />
      {cameraAnchor && !followUser && !isPlayback && (
        <Pressable
          style={[styles.recenterBtn, { bottom: 128 + insets.bottom }]}
          onPress={recenter}
          accessibilityRole="button"
          accessibilityLabel="Recenter on my location"
        >
          <View style={styles.recenterIcon}>
            <View style={styles.recenterIconDot} />
          </View>
          <Text style={styles.recenterLabel}>My location</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 20, 23, 0.12)',
    borderTopWidth: 100,
    borderTopColor: 'rgba(7, 20, 23, 0.45)',
  },
  dotOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(45, 212, 191, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.mapRoute,
    borderWidth: 2,
    borderColor: '#fff',
  },
  peerMarker: {
    alignItems: 'center',
  },
  peerDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#fff',
  },
  peerLabel: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '700',
    color: colors.text,
    backgroundColor: 'rgba(11, 30, 34, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  recenterBtn: {
    position: 'absolute',
    right: 16,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(11, 30, 34, 0.92)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 6,
  },
  recenterIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.tealLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recenterIconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.tealLight,
  },
  recenterLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
});
