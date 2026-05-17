# Deploy Run3D to the Apple App Store

This app uses **Expo EAS Build** for the iOS binary and **EAS Submit** (or Transporter) for App Store Connect. You must complete these steps on your machine with your own Apple and Expo accounts—deployment cannot be finished without your credentials.

## Prerequisites

| Requirement | Notes |
|-------------|--------|
| [Apple Developer Program](https://developer.apple.com/programs/) | $99/year; enroll as Individual or Organization |
| [App Store Connect](https://appstoreconnect.apple.com/) | Create an app record for **Run3D** |
| [Expo account](https://expo.dev/signup) | Free tier can run production builds (queue limits apply) |
| Supabase production project | Same keys you use in `.env`, stored as EAS secrets |
| Mac optional | EAS builds in the cloud; a Mac is only needed for local `eas credentials` debugging |

### Before you submit

1. **Bundle ID** — Default is `com.run3d.app`. If that ID is taken in your Apple account, change `ios.bundleIdentifier` in `app.config.js` to something you own (e.g. `com.yourcompany.run3d`).
2. **Icons** — `assets/icon.png` must be **1024×1024** for the store listing (no transparency).
3. **Privacy** — App uses **location** (foreground + background while recording). In App Store Connect → App Privacy, declare **Precise Location** with purpose “App functionality”.
4. **Review notes** — Explain that users sign in with email OTP and must allow location to record runs/rides.

---

## 1. Install EAS CLI and log in

```bash
cd run3d
npm install -g eas-cli
eas login
```

---

## 2. Link the project on Expo

```bash
eas init
```

This adds `extra.eas.projectId` to your Expo project config. Accept creating a new project if prompted.

---

## 3. Store Supabase keys for production builds

Do **not** commit `.env`. Set secrets on EAS (used at build time for `EXPO_PUBLIC_*`):

```bash
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR_REF.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "YOUR_ANON_KEY"
```

Verify:

```bash
eas secret:list
```

Production profile sets `EXPO_PUBLIC_AUTH_DEV_BYPASS=false` in `eas.json` so dev login is disabled in store builds.

---

## 4. Configure Apple credentials (first time)

```bash
eas credentials
```

Choose **iOS** → **production** → let EAS create/manage:

- Distribution certificate  
- Provisioning profile  
- App Store Connect API key (recommended for submit)

Or run during the first build:

```bash
eas build --platform ios --profile production
```

Follow prompts to sign in with Apple ID and select your team.

---

## 5. Create the app in App Store Connect

1. [App Store Connect](https://appstoreconnect.apple.com/) → **Apps** → **+** → **New App**  
2. Platform: **iOS**  
3. Name: **Run3D**  
4. Bundle ID: select `com.run3d.app` (register under [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/identifiers/list) if missing)  
5. SKU: e.g. `run3d-ios`  
6. Note the **Apple ID** (numeric) of the app — used as `ascAppId` in `eas.json` submit config.

Update `eas.json` → `submit.production.ios`:

```json
"appleTeamId": "ABCDE12345",
"ascAppId": "1234567890"
```

(`appleTeamId` = Team ID from [Membership details](https://developer.apple.com/account#MembershipDetailsCard).)

---

## 6. Build the App Store IPA

```bash
npm run build:ios
```

Equivalent:

```bash
eas build --platform ios --profile production
```

When finished, open the build URL on [expo.dev](https://expo.dev) and confirm status **Finished**.

Test on a physical device with an **internal** build first (optional):

```bash
eas build --platform ios --profile preview
eas build:run --platform ios --latest
```

---

## 7. Submit to App Store Connect

### Option A — EAS Submit (recommended)

```bash
npm run submit:ios
```

Or:

```bash
eas submit --platform ios --profile production --latest
```

First run may ask for App Store Connect API key or Apple ID app-specific password.

### Option B — Transporter (manual)

1. Download the `.ipa` from the EAS build page.  
2. Open **Transporter** on Mac → deliver the IPA to App Store Connect.

---

## 8. Complete listing and send for review

In App Store Connect for **Run3D**:

1. **App Information** — Category: Health & Fitness (or Sports).  
2. **Pricing** — Free or paid.  
3. **App Privacy** — Location data collection (linked to user account if you store activities in Supabase).  
4. **Screenshots** — 6.7", 6.5", 5.5" iPhone sizes (required). Capture from a real device or simulator.  
5. **Description**, **keywords**, **support URL**, **marketing URL** (optional).  
6. **Build** — Select the build uploaded by EAS.  
7. **App Review Information** — Demo account if reviewers need login (provide a test email that receives OTP, or document dev bypass is disabled in production).  
8. **Export compliance** — Already set: `ITSAppUsesNonExemptEncryption: false` (HTTPS only).  
9. **Submit for Review**.

Review often takes 24–48 hours. Rejections for location/background use are common—reply explaining GPS is only active during an explicit “Start activity” / “Start navigation” session.

---

## NPM scripts

| Script | Command |
|--------|---------|
| `npm run build:ios` | Production iOS build for App Store |
| `npm run submit:ios` | Submit latest production iOS build |
| `npm run build:ios:preview` | Internal ad-hoc build for device testing |

---

## Troubleshooting

| Issue | Fix |
|--------|-----|
| Bundle ID unavailable | Change `bundleIdentifier` in `app.config.js` and register new ID in Apple Developer portal |
| Missing `projectId` | Run `eas init` |
| Supabase empty in release build | Add EAS secrets; rebuild |
| “No profiles for …” | `eas credentials` → reset iOS distribution profile |
| Background location rejected | In review notes: tracking only while user is recording; not used for ads |
| Email OTP in review | Ensure Supabase SMTP/template works; give reviewer a test email |
| `git command not found` / `git --help` failed | Install [Git for Windows](https://git-scm.com/download/win), restart terminal, or run EAS with `EAS_NO_VCS=1` (see below) |

### EAS without Git (Windows)

If Git is missing or broken, either **fix Git** (recommended) or skip VCS for EAS:

**PowerShell (one command):**
```powershell
$env:EAS_NO_VCS = "1"
eas update --branch production --message "Run3D update"
```

**Or** set `EAS_NO_VCS=1` in `eas.json` build profiles (already configured in this project).

```bash
npm run update:ota
npm run build:ios:preview
```

**Lock file out of sync** (`npm ci` failed on EAS): run `npm install` locally, commit `package-lock.json`, then rebuild.

**Install Git (permanent fix):**
```powershell
winget install --id Git.Git -e
```
Close and reopen PowerShell, then `git --version` should work.

---

## Version updates

1. Bump `version` in `app.config.js` (e.g. `1.0.1`).  
2. `production` profile uses `"autoIncrement": true` for `buildNumber` on EAS.  
3. `npm run build:ios` then `npm run submit:ios`.  
4. Select new build in App Store Connect → submit new version.
