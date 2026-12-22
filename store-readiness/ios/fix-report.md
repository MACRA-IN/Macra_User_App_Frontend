# iOS App Store Readiness — PASS 2 Fix Report (`com.macra.food`)

**Branch:** `fix/ios-store-readiness` (local only — **not pushed, not merged, no EAS build run**)  
**Host OS:** Windows (macOS / Xcode 26 / Simulator / `pod install` checks remain `VERIFY-ON-EAS`)

## Status of Every Finding
| ID | Severity | Final Status | Commit | Summary |
| --- | --- | --- | --- | --- |
| **IOS-01** | BLOCKER | `BLOCKED-ON-USER` | — | Needs master icon artwork ≥ `1024×1024` px (current `assets/icon.png` is `150×150` RGBA). |
| **IOS-02** | BLOCKER | `PARTIAL` (`VERIFY-ON-EAS`) | `cf22c25` | Added `expo.ios.privacyManifests` to `app.json` (`NSPrivacyTracking: false`, 4 Required Reason APIs, 9 data types). Confirm with Xcode Privacy Report on EAS archive. |
| **IOS-03** | BLOCKER | `FIXED` | `aa3a9de` | Removed `./plugins/withMacraLiveActivity` from `app.json`, guarded `liveActivityService.js` (`LIVE_ACTIVITY_ENABLED = false`), kept files for v1.1 + added `docs/live-activity-v1.1.md`. |
| **IOS-04** | BLOCKER | `BLOCKED-ON-USER` | — | Needs final live HTTPS URLs for Privacy Policy and Terms of Use before removing demo notices in `privacy.js` and `terms.js`. |
| **IOS-05** | BLOCKER | `PARTIAL` | `dbab462` | Cleaned `eas.json` `production.env` (`EXPO_PUBLIC_APP_ENV=production`, `EXPO_PUBLIC_USE_MOCKS=false`), removed hardcoded Firebase keys from `eas.json`, added `src/config/validateProductionEnv.js`. Set secret values via `eas env:create`. |
| **IOS-06** | BLOCKER | `VERIFY-ON-EAS` | — | Windows host cannot run Xcode 26 / iOS 26 SDK archive, `altool --validate-app`, Simulator, or Instruments. |
| **IOS-07** | HIGH | `BLOCKED-ON-USER` | — | Push uses `expo-notifications` (Expo push tokens, **not** `@react-native-firebase`). Needs active Apple Developer account + APNs key in EAS credentials (no `GoogleService-Info.plist` required). |
| **IOS-08** | HIGH | `BLOCKED-ON-USER` | — | Confirm iPhone-only (`supportsTablet: false`) for v1.0, or supply `13"` iPad screenshots. |
| **IOS-09** | HIGH | `VERIFY-ON-EAS` | (docs) | Added `store-readiness/ios/screenshots/README.md` + `scripts/tools/check-screenshots.js`. |
| **IOS-10** | HIGH | `FIXED` | `8efb470` | Added explicit `expo-image-picker` plugin purpose strings (`microphonePermission: false`) and refined `NSLocationWhenInUseUsageDescription`. |
| **IOS-11** | HIGH | `PARTIAL` | — | `npm audit --omit=dev` shows 2 critical / 18 high / 9 moderate (most via build tooling / `firebase` unused web SDK — did **not** run `npm audit fix --force`). |
| **IOS-12** | MEDIUM | `PASS` | — | No social login (Sign in with Apple N/A). |
| **IOS-13** | MEDIUM | `PASS` | — | In-app 3-step account deletion exists (`src/app/delete-account.js`). |
| **IOS-14** | MEDIUM | `PASS` | — | `ITSAppUsesNonExemptEncryption: false` set in `app.json`. |
| **IOS-15** | LOW | `FIXED` | `34b084d` | Set `expo.ios.buildNumber: "1"` in `app.json` and `cli.appVersionSource: "remote"` in `eas.json`. |

## Manual Commands (Run After Providing Blocked Items)
```powershell
# Set production env vars in EAS (use your real values; never commit them)
eas env:create --environment production --name EXPO_PUBLIC_API_URL --value "https://api.34-100-197-170.sslip.io/api/v1" --visibility plaintext
eas env:create --environment production --name EXPO_PUBLIC_APP_ENV --value "production" --visibility plaintext
eas env:create --environment production --name EXPO_PUBLIC_USE_MOCKS --value "false" --visibility plaintext

# Build iOS production archive (only after blockers IOS-01, IOS-04, IOS-07, IOS-08 are resolved)
eas build -p ios --profile production
# Submit to TestFlight only after review & approval
# eas submit -p ios
```

## On-Device TestFlight Checklist
- Login with 4-digit SMS OTP, resend & rate-limit handling
- Location grant/deny/approximate & manual Madhapur address selection
- Menu browse, search, item customization, cart persistence
- Razorpay test payment (card / UPI redirect & return) + failed/cancel recovery
- Live order tracking (`CONFIRMED` → `DELIVERED`), cancellation, support ticket with photo
- Push notification (foreground, background, killed)
- Account deletion (3-step flow)
- IPv6-only (NAT64) network, VoiceOver, Dynamic Type, dark mode
