# Apple App Store Readiness Audit (iOS / iPadOS) — Macra Food (`com.macra.food`)

**Date:** 2026-12-22  
**Host OS:** Windows (no macOS / Xcode / iOS Simulator — static audit completed; runtime/archive items marked `UNVERIFIED`)  
**Pass:** PASS 1 (READ-ONLY — zero source files modified)  
**Verdict:** **NO-GO** (6 BLOCKER, 5 HIGH, 3 MEDIUM, 1 LOW findings)

---

## STEP 0 — Project Detection

| Property | Value |
| --- | --- |
| Framework | Expo Managed (`~58.0.22`) / React Native `0.88.1` / React `19.3.0` / Expo Router `~58.0.29` |
| Architecture | New Architecture enabled (`"newArchEnabled": true`), Hermes default |
| Package manager | `npm` + `package-lock.json` |
| Xcode / Swift / iOS SDK | **UNVERIFIED** (Windows host; requires macOS + Xcode 26 / iOS 26 SDK) |
| Bundle ID | `com.macra.food` ([app.json](file:///E:/Macra_Backend/frontends/Macra_User_App/app.json)) |
| Version (`CFBundleShortVersionString`) | `1.0.0` |
| Build (`CFBundleVersion`) | **Missing `ios.buildNumber` in `app.json`** (relies on `eas.json` `autoIncrement: true`) |
| Supported devices | iPhone + iPad (`"supportsTablet": true`) |
| Capabilities / Info.plist | `UIBackgroundModes: ["remote-notification"]`, `LSApplicationQueriesSchemes` (UPI schemes), `NSLocationWhenInUseUsageDescription`, `NSLocationTemporaryUsageDescriptionDictionary`, `ITSAppUsesNonExemptEncryption: false`, `NSSupportsLiveActivities: true` (via plugin) |
| Extension / Widget | `ios-widgets/MacraOrderLiveActivity/` (4 Swift/Obj-C files copied by [withMacraLiveActivity.js](file:///E:/Macra_Backend/frontends/Macra_User_App/plugins/withMacraLiveActivity.js)) |

---

## Executive Findings Table (BLOCKER & HIGH first)

| ID | Severity | Status | Area | Evidence | Recommended Fix |
| --- | --- | --- | --- | --- | --- |
| **IOS-01** | **BLOCKER** | **FAIL** | App Icon | `assets/icon.png` is **`150×150` px RGBA** (`colType=6` with alpha). | Supply **`1024×1024` PNG, NO alpha/transparency, square corners**. Add iOS 26 layered icon appearances if building with Xcode 26. |
| **IOS-02** | **BLOCKER** | **FAIL** | Privacy Manifest | No app-level `PrivacyInfo.xcprivacy` found. `react-native-razorpay` also lacks a library `PrivacyInfo.xcprivacy` (only ships one inside `sampleApps/NewArchSample/`). *(Expo/RN/AsyncStorage/Notifications/Lottie/Maps do ship manifests.)* | Add app-level `PrivacyInfo.xcprivacy` declaring Required Reason APIs (`UserDefaults`, file timestamps, etc.) and verify Xcode's "Generate Privacy Report" after archive. |
| **IOS-03** | **BLOCKER** | **FAIL** | Widget Extension | [withMacraLiveActivity.js](file:///E:/Macra_Backend/frontends/Macra_User_App/plugins/withMacraLiveActivity.js) copies Swift files into `ios/MacraOrderLiveActivity/` **without creating a WidgetKit Extension target** in `project.pbxproj`. | Either add full `withXcodeProject` target/provisioning/version-sync wiring (requires Apple Developer Team ID) or disable the plugin until the extension target is ready. |
| **IOS-04** | **BLOCKER** | **FAIL** | Guideline 2.1 / 5.1.1 | [privacy.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/app/privacy.js#L29-L37) & [terms.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/app/terms.js#L29-L37) contain `POLICY DEMO NOTICE` / `TERMS DEMO NOTICE`. | Publish final legal Privacy Policy & Terms at live HTTPS URLs and remove demo notices. |
| **IOS-05** | **BLOCKER** | **FAIL** | EAS Production Env | [eas.json](file:///E:/Macra_Backend/frontends/Macra_User_App/eas.json#L41-L55) `production` profile omits `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`, `EXPO_PUBLIC_APP_ENV`. | Configure them in EAS Environment Variables / `eas.json` `production`. |
| **IOS-06** | **BLOCKER** | **UNVERIFIED** | macOS / Xcode 26 / Archive | Windows host: cannot run `xcodebuild archive`, `altool --validate-app`, simulator/device matrix, Liquid Glass visual check, NAT64 IPv6-only test, Instruments, or VoiceOver. | Run EAS iOS build (`eas build -p ios --profile production`) on Xcode 26 / iOS 26 SDK and validate on a real iPhone via TestFlight. |
| **IOS-07** | **HIGH** | **FAIL** | APNs / Push Setup | [app.json](file:///E:/Macra_Backend/frontends/Macra_User_App/app.json) omits `ios.googleServicesFile` (`GoogleService-Info.plist`), and [notificationService.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/services/notifications/notificationService.js#L84-L87) notes iOS APNs is blocked until Apple Developer account is active. | Enable Apple Developer account, configure APNs key + provisioning profile, and attach `GoogleService-Info.plist` via EAS file secret. |
| **IOS-08** | **HIGH** | **FAIL** | iPad Screenshots | `app.json` sets `"supportsTablet": true`, which **requires 13-inch iPad screenshots** (`2064×2752` or `2048×2732`) and proper iPad layouts. | Either supply 13-inch iPad screenshots & verify split-view/Stage Manager, or set `"supportsTablet": false` for an iPhone-first launch. |
| **IOS-09** | **HIGH** | **FAIL** | Store Screenshots | No App Store Connect screenshot sets (`6.9"` `1320×2868` or `1290×2796`, JPEG/PNG, no alpha) exist in repo. | Capture 4–10 real simulator/device screenshots with no alpha channel. |
| **IOS-10** | **HIGH** | **UNVERIFIED** | `Info.plist` Purpose Strings | `expo-image-picker` is installed, but `NSPhotoLibraryUsageDescription` / `NSCameraUsageDescription` are not explicitly customized in `app.json`. | Confirm generated `Info.plist` after `expo prebuild` has specific, truthful strings (no vague defaults). |
| **IOS-11** | **HIGH** | **FAIL** | Vulnerabilities | `npm audit --omit=dev`: **2 critical, 18 high, 9 moderate (29 total)** (`cross-spawn`, `firebase`, `engine.io-client`, `expo`, `expo-sharing`). | Audit reachability and upgrade affected packages safely without breaking Expo SDK 58 pins. |
| **IOS-12** | **MEDIUM** | **PASS** | Sign in with Apple (4.8) | No third-party social login (`GoogleSignin`, Facebook, etc.) exists in `src/` — phone OTP only. | **N/A** (required only if social login is added later). |
| **IOS-13** | **MEDIUM** | **PASS** | Account Deletion (5.1.1(v)) | In-app 3-step account deletion exists at [delete-account.js](file:///E:/Macra_Backend/frontends/Macra_User_App/src/app/delete-account.js). | Verify full backend deletion flow on TestFlight review. |
| **IOS-14** | **MEDIUM** | **PASS** | Export Compliance | `ITSAppUsesNonExemptEncryption: false` is set in [app.json](file:///E:/Macra_Backend/frontends/Macra_User_App/app.json#L34). | Confirm only standard HTTPS/TLS encryption is used. |
| **IOS-15** | **LOW** | **UNVERIFIED** | Build Number | `app.json` omits explicit `ios.buildNumber` (relies on `eas.json` `autoIncrement: true`). | Set `"buildNumber": "1"` in `app.json` for clarity. |

---

## App Privacy ("Nutrition Label") Draft
- **Contact Info:** Name, Phone number, Email (optional), Physical address — *Collected, Linked to User, App Functionality (not tracking)*.
- **Location:** Precise & Coarse Location — *Collected, Linked to User, Delivery coverage & live order tracking (not tracking)*.
- **Purchases:** Order history — *Collected, Linked to User, App Functionality (not tracking)*. *(Physical food delivery — Razorpay allowed under Guideline 3.1.3(e), not IAP.)*
- **Identifiers:** Device/Push Token — *Collected, Linked to User, Order notifications (not tracking)*.
- **User Content:** Optional support ticket photos & order chat messages — *Collected, Linked to User, Customer support*.
- **Tracking (`NSPrivacyTracking`):** `false` (no IDFA, no ad SDKs, no ATT prompt needed unless tracking SDKs are added later).

## Age Rating Draft
- Expected rating: **4+** (food delivery, no violence, gambling, adult content, or open social-media feeds).

## Official Apple References to Recheck Before Upload
- Xcode 26 / iOS 26 SDK requirement (effective 28 Apr 2026): https://developer.apple.com/news/upcoming-requirements/
- App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Privacy Manifests: https://developer.apple.com/documentation/bundleresources/privacy_manifest_files

## Ready-to-Paste App Review Notes
> **Demo login:** Use the test phone number and 4-digit OTP instructions provided in App Review Credentials.  
> **Location:** Allow precise location or select a serviceable Hyderabad address (e.g., Madhapur) to browse the menu and checkout.  
> **Payments:** Physical meal delivery uses Razorpay (Test Mode for review). No digital goods or subscriptions are sold (Guideline 3.1.3(e)).  
> **Account deletion:** Profile → Delete Account (3-step confirmation flow).

## Before You Press Submit for Review Checklist
- [ ] `icon.png` is `1024×1024` PNG **with NO alpha channel**
- [ ] App-level `PrivacyInfo.xcprivacy` added + Xcode Privacy Report reviewed
- [ ] Live Activity WidgetKit extension target wired (or plugin temporarily disabled)
- [ ] Live HTTPS Privacy Policy & Terms URLs (no demo notices)
- [ ] `eas.json` `production` has `EXPO_PUBLIC_API_URL` & `EXPO_PUBLIC_USE_MOCKS=false`
- [ ] `GoogleService-Info.plist` + APNs key configured in Apple Developer / EAS
- [ ] `6.9"` iPhone screenshots uploaded (plus `13"` iPad set **or** `supportsTablet: false`)
- [ ] Validated TestFlight build built with Xcode 26 / iOS 26 SDK tested on a real iPhone (including NAT64 IPv6-only network).
