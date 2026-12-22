# Google Play Store Readiness Audit (Android) — Macra Food (`com.macra.food`)

**Date:** 2026-12-22  
**Pass:** PASS 1 (READ-ONLY — zero source files modified)  
**Verdict:** **NO-GO** (6 BLOCKER, 6 HIGH, 3 MEDIUM, 1 LOW findings + native/device checks UNVERIFIED due to missing local Android SDK/AAB)

---

## STEP 0 — Project Detection

| Property | Value |
| --- | --- |
| Framework | Expo Managed (`~58.0.22`) / React Native `0.88.1` / React `19.3.0` / Expo Router `~58.0.29` |
| Architecture | New Architecture enabled (`"newArchEnabled": true`), Hermes (Expo SDK 58 default) |
| Package manager / Lockfile | `npm` + `package-lock.json` |
| Node / JDK | Node `v24.11.0`, JDK `C:\Program Files\Java\jdk-21` |
| Android SDK / `adb` / `eas` / `bundletool` | **Not installed / not in PATH** (`ANDROID_HOME=` empty) |
| `android.package` (`applicationId`) | `com.macra.food` ([app.json](file:///E:/Macra_Backend/frontends/Macra_User_App/app.json)) |
| `version` (`versionName`) | `1.0.0` |
| `android.versionCode` | **Missing in `app.json`** (relies on `eas.json` `autoIncrement: true`) |
| `minSdk` / `targetSdk` / `compileSdk` | Managed by Expo SDK 58 at prebuild time (no `android/` directory in repo) |
| Build output (`production`) | AAB (`eas.json`: `"buildType": "app-bundle"`) |
| Modules | Single Expo app; 40 native modules detected under `node_modules/` with `android/` dirs |
| Git tracked secrets scan | **PASS** — no `.env`, `.jks`, `.keystore`, `.p12`, `google-services.json`, or service accounts tracked |

---

## Executive Findings Table (BLOCKER & HIGH first)

| ID | Severity | Status | Area | Evidence | Recommended Fix |
| --- | --- | --- | --- | --- | --- |
| **GP-01** | **BLOCKER** | **FAIL** | Store Assets / Icon | `assets/icon.png`, `assets/android-icon-foreground.png`, `assets/splash-icon.png` are **`150×150` px** (PNG 8-bit RGBA). | Export crisp `1024×1024` `icon.png` (and `512×512` Play Store listing icon, 32-bit PNG ≤1024 KB) and proper `432×432`+ adaptive foreground/splash assets. |
| **GP-02** | **BLOCKER** | **FAIL** | Policy / Privacy | [privacy.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/app/privacy.js#L29-L37) displays `POLICY DEMO NOTICE` placeholder disclaimer; no public HTTPS privacy policy URL configured. | Publish final legal Privacy Policy at a live HTTPS URL (e.g. `https://macra.in/privacy`), remove demo notice, and link it in-app and in Play Console. |
| **GP-03** | **BLOCKER** | **FAIL** | Policy / Terms | [terms.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/app/terms.js#L29-L37) displays `TERMS DEMO NOTICE` placeholder disclaimer. | Replace with final binding Terms & Conditions and remove demo notice. |
| **GP-04** | **BLOCKER** | **FAIL** | EAS Production Env | [eas.json](file:///E:/Macra_Backend/frontends/Macra_User_App/eas.json#L41-L55) `production` profile omits **`EXPO_PUBLIC_API_URL`**, `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`, and `EXPO_PUBLIC_APP_ENV`. `.env.production` is untracked so cloud EAS builds will miss it. | Add `EXPO_PUBLIC_API_URL=https://api.34-100-197-170.sslip.io/api/v1`, `EXPO_PUBLIC_APP_ENV=production`, etc. to EAS Environment Variables / `eas.json` `production`. |
| **GP-05** | **BLOCKER** | **FAIL** | Account Deletion URL | In-app 3-step deletion exists ([delete-account.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/app/delete-account.js)), calling `POST /api/v1/users/me/account/deletion-request`, **but no external web deletion URL** is configured for Play Data safety. | Host a public web deletion-request page (e.g. `https://macra.in/delete-account`) and enter it in Play Console Data safety. |
| **GP-06** | **BLOCKER** | **UNVERIFIED** | Build / 16 KB / Runtime | No `android/` directory, no `eas` CLI / `ANDROID_HOME` / `adb` / `bundletool` locally. AAB size, `targetSdk` 36+, 16 KB ELF alignment, R8 mapping, merged manifest, and device matrix could not be built or tested. | Install `eas-cli` (or Android SDK + emulator) and run `eas build -p android --profile production` + `bundletool` + 16 KB emulator tests. |
| **GP-07** | **HIGH** | **FAIL** | FCM Push Config | [app.json](file:///E:/Macra_Backend/frontends/Macra_User_App/app.json) has no `android.googleServicesFile` for Firebase Cloud Messaging on standalone Android builds. | Add `google-services.json` (via EAS file secret, not committed) and reference it in `app.json`. |
| **GP-08** | **HIGH** | **FAIL** | Supply Chain / CVEs | `npm audit --omit=dev` reported **2 critical, 18 high, 9 moderate (29 total)** including `cross-spawn` (critical), `firebase`/`@firebase/firestore`, `engine.io-client`, `expo`, `expo-sharing`. | Audit reachability and upgrade affected packages via `npm audit fix` (without breaking Expo SDK 58 pins) and re-run tests. |
| **GP-09** | **HIGH** | **FAIL** | Payments / Native Manifest | `react-native-razorpay` `AndroidManifest.xml` declares `com.razorpay.CheckoutActivity` without explicit `android:exported`, and `build.gradle` falls back to `targetSdkVersion 28` if `rootProject.ext` is absent. | Verify merged manifest after `expo prebuild` ensures `android:exported="false"` (or tools override) and `targetSdk` overridden by Expo rootProject. |
| **GP-10** | **HIGH** | **UNVERIFIED** | Versioning | `app.json` omits explicit `android.versionCode`. | Set `"versionCode": 1` in `app.json` alongside `eas.json` `"autoIncrement": true`. |
| **GP-11** | **HIGH** | **FAIL** | Store Assets Missing | No `feature-graphic.png` (`1024×500`, no alpha) and no verified Play Store phone/tablet screenshots directory formatted for Play Console. | Generate real device screenshots (4–8 phone screenshots + 7"/10" tablet if `supportsTablet`) and a `1024×500` feature graphic. |
| **GP-12** | **HIGH** | **UNVERIFIED** | Permissions / Photo Picker | `expo-image-picker` is installed; `app.json` declares `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `POST_NOTIFICATIONS`, `VIBRATE`. Verify merged manifest does **not** pull `READ_MEDIA_IMAGES` / `CAMERA` unintentionally. | Confirm Android Photo Picker is used and inspect merged manifest permissions via `bundletool dump manifest`. |
| **GP-13** | **MEDIUM** | **PASS** | Design / Quality | Automated unit tests **12/12 passed** (`358 ms`), zero Unicode emojis in `src/`, single-input OTP autofill, safe-area Razorpay WebView header, `GET` dedupe/retry-only-GET, offline catalogue cache. | Maintain in CI. |
| **GP-14** | **MEDIUM** | **PASS** | Security / Secrets | No `.env`, keystore, or `google-services.json` committed to git. Production API URLs use HTTPS only (`*.34-100-197-170.sslip.io`). `rawError` stripped outside `__DEV__`. | Keep Razorpay in Test Mode until KYC/live approval. |
| **GP-15** | **MEDIUM** | **UNVERIFIED** | Android Vitals / Crash Reporting | No Crashlytics / Sentry SDK detected in `package.json`. | Add Sentry (`@sentry/react-native`) or Firebase Crashlytics with R8 mapping & native symbol upload to track crash rate (`<1.09%`) and ANR rate (`<0.47%`). |
| **GP-16** | **LOW** | **FAIL** | `eas.json` Mock Flags | `eas.json` `development` & `preview` profiles set `"EXPO_PUBLIC_USE_MOCKS": "true"`. | Keep `production` strictly `"false"`; consider setting `preview` to `"false"` when testing real orders. |

---

## Policy & Declaration Checklists

- **App Content (Play Console):**
  - **Privacy Policy URL:** **FAIL** (needs live HTTPS page, remove demo notice in `privacy.js`).
  - **Account Deletion:** In-app **PASS** ([delete-account.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/app/delete-account.js)); external web deletion URL **FAIL**.
  - **Data Safety Draft:**
    - *Personal info:* Name, Phone number, Email (optional), Address — collected, encrypted in transit, deletion supported.
    - *Location:* Approximate & Precise (`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`) — delivery coverage, kitchen assignment, live tracking.
    - *Financial info:* Purchase history; payments processed by Razorpay (physical food delivery, **NOT** Play Billing digital goods).
    - *Device or other IDs:* Push/FCM token (`POST_NOTIFICATIONS`) — order status notifications.
    - *Photos/Files:* Optional support ticket attachments (`expo-image-picker`).
  - **Content Rating:** Everyone / food delivery, no violence, no gambling, no user-generated public feeds (private order support chat only).
  - **Ads:** No ads.
  - **Target API:** Verify Expo SDK 58 prebuild outputs `targetSdkVersion >= 36` (official reference: https://developer.android.com/google/play/requirements/target-sdk).
  - **16 KB Page Size:** Verify all `.so` files in final AAB (React Native `0.88.1`, Hermes, `lottie-react-native`, `react-native-maps`, `react-native-reanimated`/`worklets`, `react-native-screens`, `react-native-svg`) via `llvm-readelf -lW` / `zipalign -c -P 16 -v 4` (official reference: https://developer.android.com/guide/practices/page-sizes).

---

## Prioritised Fix Plan (PASS 2 — waiting for your approval)
1. **Blockers (Code/Config):** Add `EXPO_PUBLIC_API_URL` & `versionCode` to `eas.json`/`app.json`; remove `POLICY DEMO NOTICE` / `TERMS DEMO NOTICE` once final legal copy is ready; create public web URLs for `/privacy` and `/delete-account`. *(~2–4h + legal copy)*
2. **Assets:** Replace `150×150` `icon.png`, `android-icon-foreground.png`, `splash-icon.png` with `1024×1024` / `512×512` crisp PNGs; add `1024×500` feature graphic & 4–8 phone screenshots. *(~1–2h)*
3. **Security / Dependencies:** Resolve critical/high `npm audit` items (`cross-spawn`, `firebase`, `engine.io-client`) carefully without breaking Expo 58 pins; add `googleServicesFile` via EAS file secret. *(~2h)*
4. **Native Build & Verification:** Install `eas-cli` (or Android SDK), build `production` AAB, inspect merged manifest (`targetSdk`, `READ_MEDIA_*`, `CheckoutActivity` `android:exported`), check 16 KB `.so` alignment, and run device matrix + `monkey` test. *(~3–4h)*
5. **Observability:** Add Sentry/Crashlytics for Android vitals tracking. *(~1h)*

## Ready-to-Paste Play Console Reviewer Notes
> **App access:** Use a test phone number provided separately in Play Console App Access credentials (4-digit SMS OTP login).  
> **Location:** Allow precise location or manually search/select a serviceable Hyderabad address (e.g., Madhapur) to browse the menu and place an order.  
> **Payments:** Physical meal delivery uses Razorpay (currently in Test Mode for review). No digital goods are sold.  
> **Account deletion:** Profile → Delete Account (3-step confirmation flow).

## Before You Press Publish Checklist
- [ ] `icon.png` ≥ `1024×1024` & Play listing icon `512×512` (32-bit PNG)
- [ ] `feature-graphic.png` `1024×500` (no alpha) + 4–8 real screenshots
- [ ] Live HTTPS Privacy Policy URL + external Account Deletion URL (no demo notices)
- [ ] `eas.json` `production` has `EXPO_PUBLIC_API_URL` & `EXPO_PUBLIC_USE_MOCKS=false`
- [ ] `google-services.json` configured via EAS file secret
- [ ] AAB built cleanly, `targetSdk >= 36`, 16 KB `.so` alignment verified
- [ ] Razorpay live-mode switch approved **after** KYC (or clearly noted for internal/closed test)
- [ ] Closed test: if personal developer account created after Nov 13 2023, 12 testers opted in continuously for 14 days before production release.
