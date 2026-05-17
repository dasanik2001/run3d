import Constants from 'expo-constants';
import { Platform } from 'react-native';

export function getGoogleMapsApiKey(): string | null {
  const key =
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ??
    Constants.expoConfig?.android?.config?.googleMaps?.apiKey;
  if (!key || String(key).length < 10) return null;
  return String(key);
}

/** Release Android builds need a Google Maps API key or MapView can crash natively. */
export function hasAndroidMapsApiKey(): boolean {
  if (Platform.OS !== 'android') return true;
  return getGoogleMapsApiKey() != null;
}
