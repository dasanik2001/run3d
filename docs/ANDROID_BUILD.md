# Android preview build — fix launch crash

## Most common causes

### 1. “Access blocked” / OpenStreetMap tile policy message

Do **not** load map tiles from `tile.openstreetmap.org` inside the app. OSM’s public servers block that and show policy violation tiles.

Run3D uses **Google Maps on Android** (with your API key) and **Apple Maps on iOS**. Rebuild after pulling the latest code.

### 2. Missing Google Maps API key (native crash when map opens)

Android **release/preview** builds embed `react-native-maps` with **Google Maps**. Without an API key, the app often **crashes** when the map screen loads (or on launch if you’re already signed in).

**Fix:**

1. [Google Cloud Console](https://console.cloud.google.com/) → create project → enable **Maps SDK for Android**, **Places API**, and **Geocoding API** (destination search uses the same key).
2. Create an API key (restrict to Android + your package `com.run3d.app` for the SDK; allow Places + Geocoding for server-style HTTP from the app).
3. Add to EAS (used at build time):

```bash
eas secret:create --scope project --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY --value "AIza..."
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://xxx.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "eyJ..."
```

4. Rebuild:

```bash
eas build --platform android --profile preview --clear-cache
```

### 3. Missing Supabase env in EAS build

If `EXPO_PUBLIC_SUPABASE_*` were not set when building, auth/storage can misbehave. Set both secrets above.

### 4. Bad OTA update (`eas update`)

If the app crashes immediately after you published an update, reinstall the APK **or** publish a fixed update. New builds use `checkAutomatically: ON_ERROR_RECOVERY` to reduce this.

---

## Quick test without rebuilding

- **Expo Go:** `npx expo start` (does not use the preview APK).
- **Uninstall** the old APK, install the newest build from expo.dev.

---

## Get crash logs

```bash
adb logcat | findstr -i "run3d\|AndroidRuntime\|FATAL"
```

Or connect the phone and run the app once; look for `FATAL EXCEPTION` in logcat.
