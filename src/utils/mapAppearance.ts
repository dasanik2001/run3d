import { Platform } from 'react-native';
import { GOOGLE_MAP_DARK_STYLE } from '../theme/googleMapDarkStyle';
import { hasAndroidMapsApiKey } from './mapsConfig';

/** Map screens always render in dark mode (tiles + system chrome). */
export const MAP_USER_INTERFACE_STYLE = 'dark' as const;

export function getGoogleMapProviderProps(): { customMapStyle?: object[] } {
  if (Platform.OS === 'android' && hasAndroidMapsApiKey()) {
    return { customMapStyle: [...GOOGLE_MAP_DARK_STYLE] };
  }
  return {};
}

export function getMapType(): 'mutedStandard' | 'standard' {
  return Platform.OS === 'ios' ? 'mutedStandard' : 'standard';
}
