import { useCallback, useEffect, useRef } from 'react';
import { Dimensions, Platform, StyleSheet, Text, View } from 'react-native';
import MapView, {
  Marker,
  PROVIDER_DEFAULT,
  PROVIDER_GOOGLE,
  type MapView as MapViewType,
} from 'react-native-maps';
import { colors } from '../theme';
import type { LatLng } from '../utils/geo';
import {
  getGoogleMapProviderProps,
  getMapType,
  MAP_USER_INTERFACE_STYLE,
} from '../utils/mapAppearance';
import { hasAndroidMapsApiKey } from '../utils/mapsConfig';
import { MapUnavailable } from './MapUnavailable';

const WINDOW_HEIGHT = Dimensions.get('window').height;
/** Match ride setup overlay: 50% map, 50% bottom sheet */
const FIT_PADDING = {
  top: 140,
  right: 40,
  bottom: Math.round(WINDOW_HEIGHT * 0.52),
  left: 40,
};

type Props = {
  start: LatLng | null;
  destination: LatLng | null;
  onMapPress?: () => void;
};

export function RideSetupMap({ start, destination, onMapPress }: Props) {
  const mapRef = useRef<MapViewType>(null);

  const fitMap = useCallback(() => {
    if (!mapRef.current || !start) return;

    if (destination) {
      mapRef.current.fitToCoordinates([start, destination], {
        edgePadding: FIT_PADDING,
        animated: true,
      });
      return;
    }

    mapRef.current.animateToRegion(
      {
        latitude: start.latitude,
        longitude: start.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      },
      400,
    );
  }, [start, destination]);

  useEffect(() => {
    const t = setTimeout(fitMap, 350);
    return () => clearTimeout(t);
  }, [fitMap]);

  if (!hasAndroidMapsApiKey()) {
    return (
      <View style={styles.container}>
        <MapUnavailable title="Map preview unavailable" />
      </View>
    );
  }

  const initial = start ?? {
    latitude: 37.7749,
    longitude: -122.4194,
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
        initialRegion={{
          latitude: initial.latitude,
          longitude: initial.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={false}
        showsMyLocationButton={false}
        rotateEnabled
        pitchEnabled={false}
        scrollEnabled
        zoomEnabled
        zoomTapEnabled
        scrollDuringRotateOrZoomEnabled
        onPress={onMapPress}
        mapType={getMapType()}
        userInterfaceStyle={MAP_USER_INTERFACE_STYLE}
        {...getGoogleMapProviderProps()}
      >
        {start && (
          <Marker coordinate={start} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={styles.startMarker}>
              <View style={styles.startDot} />
              <View style={styles.startLabelWrap}>
                <Text style={styles.startLabelText}>You</Text>
              </View>
            </View>
          </Marker>
        )}
        {destination && (
          <Marker
            coordinate={destination}
            anchor={{ x: 0.5, y: 1 }}
            tracksViewChanges={false}
          >
            <View style={styles.destMarker}>
              <View style={styles.destPinHead} />
              <View style={styles.destPinTail} />
            </View>
          </Marker>
        )}
      </MapView>
      <View style={styles.vignette} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 20, 23, 0.18)',
    borderTopWidth: 120,
    borderTopColor: 'rgba(7, 20, 23, 0.5)',
  },
  startMarker: {
    alignItems: 'center',
  },
  startDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.tealLight,
    borderWidth: 3,
    borderColor: '#fff',
  },
  startLabelWrap: {
    marginTop: 4,
    backgroundColor: 'rgba(11, 30, 34, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  startLabelText: {
    color: colors.tealLight,
    fontSize: 10,
    fontWeight: '800',
  },
  destMarker: {
    alignItems: 'center',
    width: 28,
    height: 36,
  },
  destPinHead: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.orange,
    borderWidth: 2,
    borderColor: '#fff',
  },
  destPinTail: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.orange,
  },
});
