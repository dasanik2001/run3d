/** @type {import('expo/config').ExpoConfig} */
const easProjectId = '95fec5c8-7430-49d4-82a3-4e1a25e51e17';

module.exports = {
  name: 'Run3D',
  slug: 'run3d',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  newArchEnabled: false,
  runtimeVersion: {
    policy: 'appVersion',
  },
  updates: {
    url: `https://u.expo.dev/${easProjectId}`,
    checkAutomatically: 'ON_ERROR_RECOVERY',
    fallbackToCacheTimeout: 0,
  },
  splash: {
    image: './assets/icon.png',
    resizeMode: 'contain',
    backgroundColor: '#1a1030',
  },
  ios: {
    icon: './assets/icon.png',
    supportsTablet: true,
    bundleIdentifier: 'com.run3d.app',
    buildNumber: '1',
    config: {
      usesNonExemptEncryption: false,
    },
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Run3D needs your location to record your run or ride and show it on the map in real time.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'Run3D continues tracking your activity when the screen is locked or you switch apps.',
      UIBackgroundModes: ['location'],
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    icon: './assets/icon.png',
    softwareKeyboardLayoutMode: 'pan',
    versionCode: 1,
    config: {
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
      },
    },
    adaptiveIcon: {
      foregroundImage: './assets/icon.png',
      backgroundColor: '#1a1030',
    },
    package: 'com.run3d.app',
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'FOREGROUND_SERVICE',
      'FOREGROUND_SERVICE_LOCATION',
    ],
  },
  plugins: [
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Run3D needs your location to record your run or ride and show it on the map in real time.',
        locationAlwaysAndWhenInUsePermission:
          'Run3D continues tracking when the screen is locked or you switch apps.',
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
      },
    ],
    'expo-asset',
    'expo-font',
    'expo-updates',
  ],
  extra: {
    eas: {
      projectId: easProjectId,
    },
  },
};
