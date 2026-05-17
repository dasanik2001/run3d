# Run3D — Live activity tracker with 3D map follow

MVP React Native (Expo **SDK 54**) app for **iOS and Android** that records your run or ride with live GPS and draws your route on a **tilted 3D-style map** (Strava-like stats + follow camera).

Compatible with the current **Expo Go** app from the App Store (SDK 54).

## Features

- Live location tracking while recording (distance, time, pace, speed, elevation gain)
- Real-time route polyline on the map
- 3D perspective: camera **pitch ~58°** and **heading** follow your direction of travel
- **iOS**: Apple Maps (`mutedStandard`) with 3D buildings in supported areas
- **Android**: Google Maps (requires free API key in EAS secrets)
- Start / Pause / Resume / Finish controls
- **Saves finished activities** per account (local + Supabase cloud)
- **Email magic code** sign-in (no password)
- **Must be signed in** to start recording
- **History playback** with moving 3D map camera along the route
- **Group invite** (6-letter code) — see friends within **1 km** on the map
- **Per-person route preview** in history — one runner at a time, not all routes overlaid
- **Background GPS** while recording (lock screen / switch apps) when Always location is granted

## Account & backend (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. **Authentication → Providers → Email**: enable Email, enable **Confirm email** if you want (optional for OTP).
3. Run `supabase/schema.sql` in **SQL Editor**.
4. Copy **Project URL** and **anon public** key from **Settings → API**.
5. Create `.env` from the example:

```bash
cp .env.example .env
```

Fill in:

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

6. Restart Expo: `npx expo start -c`

Sign in with your email → enter the **6-digit code** from the email → record activities tied to your account.

### Email shows a “Sign in” link instead of a code?

Supabase sends a **link** or **OTP** based on the **Magic link** email template—not the app code.

1. Dashboard → **Authentication** → **Email Templates** → **Magic link**
2. Use `{{ .Token }}` in the body (6-digit code)
3. Remove `{{ .ConfirmationURL }}` and any “Sign in” button

Full copy-paste template: [`supabase/email-otp-template.md`](supabase/email-otp-template.md)

### Development: avoid email rate limits

In **development** (`__DEV__`), auth bypass is **on** by default:

- Tap **Dev login (skip email — no rate limit)** on the sign-in screen, or
- Tap **Send magic code** then enter any **6 digits** (e.g. `000000`) — no email is sent.

Disable for testing real OTP: add to `.env`:

```env
EXPO_PUBLIC_AUTH_DEV_BYPASS=false
```

Production builds never use dev bypass (`__DEV__` is false).

### Group runs & playback

1. Tap **Invite** → create or join with a 6-letter code before/during recording.
2. Both people **Finish** their activity in the same group.
3. **History** → pick an activity → map **plays back** that runner’s route (Play / Pause / Restart).
4. Use **Preview runner** chips to switch people — only **one full route** is drawn at a time.
5. If another runner was **within 1 km** at the same moment in time, their **marker** appears (not their full route).

Optional cloud tables: run `supabase/schema-groups.sql` after `schema.sql`.

**Group ride sync** (shared destination + start together) requires `group_ride_plans`. Run **`supabase/schema-groups-ride-plan.sql`** in Supabase SQL Editor (or the ride-plan section at the end of `schema-groups-fix-rls.sql`). If you see `Could not find the table 'public.group_ride_plans'`, that migration has not been applied yet.

If group invite/join fails (recursion or RLS errors on `group_members`), run `supabase/schema-groups-fix-rls.sql` in the Supabase SQL editor, then retry with a **new** invite code.

### Share run as transparent PNG

After saving or from **History** / playback, tap **Share run** (or **Share transparent PNG** on the saved toast). The app builds a **transparent PNG** with:

- Route outline (your GPS path)
- Total time
- Total distance
- Estimated average calories (MET-based, ~70 kg default)

Install share dependencies:

```bash
npx expo install expo-sharing react-native-svg react-native-view-shot
```

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ (LTS recommended)
- npm or yarn
- **iOS device**: iPhone + [Expo Go](https://apps.apple.com/app/expo-go/id982107779) from the App Store
- Same Wi‑Fi network for your Mac/PC and iPhone (or use tunnel — see below)
- For best GPS testing: **test outdoors** or near a window; simulators fake location poorly

## Setup

```bash
cd run3d
# optional clean install after SDK upgrade (PowerShell):
# Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
npm install
npx expo start -c
```

If packages drift, align versions with Expo:

```bash
npx expo install --fix
npx expo install expo-task-manager expo-file-system
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill
```

## Preview on a physical iPhone (recommended)

1. Install **Expo Go** on your iPhone from the App Store.
2. On your computer, from the `run3d` folder, run:
   ```bash
   npx expo start
   ```
3. When the Metro bundler opens, scan the **QR code** with your iPhone camera (or the QR scanner inside Expo Go).
4. Allow **location** when prompted — choose **While Using the App**.
5. Tap **Start activity** and walk or drive slowly; the map tilts and follows you, and the cyan line shows your path.
6. When prompted on iOS, choose **Allow While Using App**, then **Change to Always Allow** for background recording.
7. Tap **Finish** to save the activity. Open **History** to view past routes.

### Background recording

- While recording, you can lock your phone or switch apps; GPS keeps logging if **Always** location is allowed.
- Android shows a persistent **Run3D** notification while tracking (required for background GPS).
- If the app is force-quit, open Run3D again — an in-progress recording is restored from disk when possible.

### If the phone cannot reach your computer

```bash
npx expo start --tunnel
```

Requires an Expo account (free). Tunnel is slower but works across networks.

### iOS Simulator (limited GPS)

```bash
npx expo start --ios
```

In Simulator: **Features → Location → City Run** (or custom GPX) to simulate movement. 3D map tilt works; real-device testing is better for GPS accuracy.

## Android preview

1. Install [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent) on Android.
2. Run `npx expo start` and scan the QR code.
3. Grant location permission when asked.

## Project structure

```
run3d/
  App.tsx                      # Root screen
  src/
    hooks/useActivityTracker.ts  # GPS + stats
    components/ActivityMap.tsx   # Map, polyline, 3D camera
    components/StatsOverlay.tsx  # Live metrics
    components/ControlBar.tsx    # Start / pause / finish
    utils/geo.ts                 # Distance, bearing, formatting
```

## Map data notes

- **iOS** uses Apple Maps (no API key; subject to Apple terms).
- **Android** uses Google Maps via `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` (free tier credit on Google Cloud). Do not use OSM’s `tile.openstreetmap.org` in the app — it is blocked by their tile usage policy.
- Place search may use Nominatim/Photon with low-volume, identified requests only.

## App Store (iOS)

Production release uses **EAS Build** and **App Store Connect**. Full checklist:

**[docs/APP_STORE_IOS.md](docs/APP_STORE_IOS.md)**

Quick start (after Apple Developer + Expo login):

```bash
npm install -g eas-cli
eas login
eas init
# set EAS secrets for EXPO_PUBLIC_SUPABASE_* (see doc)
npm run build:ios
npm run submit:ios
```

## Next steps (beyond MVP)

- Background recording + lock-screen controls
- Post-run 3D flyover replay (spline camera animation)
- Save activities locally (SQLite) and export GPX
- MapLibre + terrain for Google Earth–style elevation
- Development build (`expo prebuild`) for background location

## Troubleshooting

| Issue | Fix |
|--------|-----|
| Map blank on Android | Check internet; OSM tiles need network |
| Location always null | Use a real device outdoors; enable Location Services |
| Expo Go won’t connect | Same Wi‑Fi or `npx expo start --tunnel` |
| Route jumps | Normal under trees/urban canyons; MVP filters large jumps |

## License

MIT — map data remains subject to Apple / OpenStreetMap provider terms.
