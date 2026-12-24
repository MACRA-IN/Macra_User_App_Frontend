# App Store listing and release gates — MACRA (com.macra.food)

Draft written 24 Dec 2026 from the code on `feat/macra-dec24-fixes`. Earlier audit: `store-readiness/ios/report.md`, fixes: `store-readiness/ios/fix-report.md`.

## Listing text (limits checked by `node scripts/tools/check-store-text.mjs`)

| Field | Limit | Text |
|---|---|---|
| App name | 30 | `MACRA: Protein Meals Delivery` |
| Subtitle | 30 | `Fresh high-protein food` |
| Keywords | 100 bytes | `protein,meals,healthy,food delivery,hyderabad,diet,fitness,bowls,salad,calories` |
| Promotional text | 170 | `Fresh high-protein meals from MACRA kitchens, delivered fast in Hyderabad.` |
| Category | — | Food & Drink (secondary: Health & Fitness) |
| Support URL / Privacy URL | — | **OWNER-INPUT** (must be live HTTPS pages on macra.in) |
| Description | 4000 | Same text as `android.md` |
| Availability | — | India only for v1.0 |

## Technical gates

| Gate | Result | Evidence |
|---|---|---|
| Xcode 26 / iOS 26 SDK | Via EAS | EAS build images for SDK 58 use Xcode 26 (check the build log's Xcode line on the first build) |
| Deployment target | PASS | RN 0.88 minimum (iOS 15.1+), above the iOS 13 floor |
| Privacy manifest | PASS | `app.json ios.privacyManifests`: no tracking; required-reason APIs UserDefaults CA92.1, FileTimestamp C617.1/0A2A.1, SystemBootTime 35F9.1, DiskSpace E174.1/85F4.1; 13 collected data types, all App Functionality, none for tracking |
| Purpose strings | PASS | Location when-in-use, photos, camera set in app.json / expo-image-picker plugin; microphone disabled |
| supportsTablet | PASS | `false` for v1.0 (no iPad layouts or 13" screenshots tested) — commit 019060a |
| Background modes | Note | `UIBackgroundModes: remote-notification` (expo-notifications background delivery of order updates). No location/audio/fetch modes. Remove it if silent pushes are never sent |
| Encryption | PASS | `ITSAppUsesNonExemptEncryption: false` (only HTTPS/OS crypto) |
| Live Activity | Disabled | Plugin off for v1.0 (IOS-03) |
| Account deletion in app | PASS | Profile → Account Settings → Delete Account (Guideline 5.1.1(v)); 409 while an order is active |
| Sign in with Apple | Not required | Only phone-number OTP sign-in; no third-party or social login (Guideline 4.8) |
| Payments | PASS | Physical goods: Razorpay / COD allowed, no IAP (3.1.3(e)) |
| App icon 1024 no alpha | **OWNER-INPUT** | current `assets/icon.png` is 150×150 RGBA; run `scripts/make-brand-assets.mjs` after adding the master |
| Screenshots | **OWNER-INPUT** / DEVICE | 6.9" (1320×2868 or 1290×2796) required; 6.5" (1284×2778 or 1242×2688) optional. 3–10 each |
| Review notes | Draft | `review-notes.md` |
| App Privacy labels | Draft | `app-privacy.md` |
| Age rating | Draft | `store-readiness/ios/age-rating-answers.md` (no objectionable content → 4+) |
