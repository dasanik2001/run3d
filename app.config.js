/** @type {import('expo/config').ExpoConfig} */
module.exports = {
  name: 'Run3D',
  slug: 'run3d',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  newArchEnabled: false,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#1a1030',
  },
  ios: {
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
    softwareKeyboardLayoutMode: 'pan',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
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
  ],
  extra: {
    eas: {
      projectId: '1ff74de8-1661-4490-864c-06e04f6b99b7',
    },
  },
};
