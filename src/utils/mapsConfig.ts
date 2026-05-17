import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Release Android builds need a Google Maps API key or MapView can crash natively. */
export function hasAndroidMapsApiKey(): boolean {
  if (Platform.OS !== 'android') return true;
  const key =
    Constants.expoConfig?.android?.config?.googleMaps?.apiKey ??
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  return Boolean(key && String(key).length > 10);
}
