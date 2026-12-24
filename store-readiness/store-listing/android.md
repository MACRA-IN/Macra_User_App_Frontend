# Google Play listing and release gates — MACRA (com.macra.food)

Draft written 24 Dec 2026 from the code on `feat/macra-dec24-fixes`. Items marked **OWNER-INPUT** need the owner; **DEVICE** needs a real build.

## Listing text (limits checked by `node scripts/tools/check-store-text.mjs`)

| Field | Limit | Text |
|---|---|---|
| App name | 30 | `MACRA: Protein Meals Delivery` |
| Short description | 80 | `Fresh high-protein meals from MACRA kitchens, delivered fast in Hyderabad.` |
| Category | — | Food & Drink |
| Contact email | — | support@macra.in (**OWNER-INPUT**: mailbox must exist) |
| Privacy policy URL | — | `https://<api-host>/account-deletion` is live after deploy; privacy URL **OWNER-INPUT** (host the in-app policy text on macra.in) |
| Account deletion URL | — | `https://<api-host>/account-deletion` (served by macra-server, see DEPLOY.md) |

Full description (<= 4000 characters):

```
MACRA cooks fresh, high-protein meals in its own kitchens in Hyderabad and delivers them to your door.

• Order in a few taps: browse bowls, wraps and meals with protein, carbs, fat and calories on every dish.
• Know when it arrives: every order shows a delivery time range worked out from the kitchen queue, preparation time and the road distance to you.
• Track your order live, chat with your delivery partner and get updates when your order is confirmed, picked up and delivered.
• Pay your way: UPI, cards, net banking and wallets through Razorpay, or Cash on Delivery where available.
• Save addresses with a map pin so the rider finds your door.
• Download GST invoices for your orders.
• Get help fast: raise a support ticket with a photo from the order screen.

MACRA delivers within about 2 km by road of a MACRA kitchen. If we do not deliver to you yet, you can ask us to come to your area.

Your data: we use your phone number to sign you in, your location only while you use the app, and we never sell your data. You can delete your account at any time in Profile > Account Settings.
```

## Graphic assets (all **OWNER-INPUT** until the masters exist)

| Asset | Spec | Status |
|---|---|---|
| App icon | 512×512, 32-bit PNG, ≤ 1 MB | `assets/store/play-icon-512.png` is produced by `scripts/make-brand-assets.mjs` once `assets/brand/icon-master-1024.png` exists |
| Feature graphic | 1024×500 PNG or JPEG, no alpha | Not made — design needed |
| Phone screenshots | ≥ 4 (max 8), PNG/JPEG, 16:9 or 9:16, each side 320–3840 px | Take on a device from a preview build (DEVICE-TEST.md) |
| Tablet screenshots | Only if tablets are targeted | Not targeted for v1.0 |

## Technical gates

| Gate | Result | Evidence |
|---|---|---|
| targetSdk 36 | PASS | `node_modules/react-native/gradle/libs.versions.toml`: targetSdk 36, compileSdk 37, minSdk 24 (Expo SDK 58 / RN 0.88 defaults; no override in app.json) |
| AAB | PASS (config) | EAS `production` profile builds an app bundle by default (no `buildType: apk`); `preview` is the APK for testing |
| 64-bit | PASS (default) | RN 0.88 ships arm64-v8a + x86_64 (and armeabi-v7a, x86) |
| 16 KB page size | PASS (expected) / DEVICE | NDK 27.1 (`ndkVersion`), RN ≥ 0.77 and Expo SDK 58 native libs are 16 KB aligned. Verify with `zipalign -c -P 16 -v 4 app.apk` or Play Console's App bundle explorer after the first build |
| Permissions | PASS with notes | app.json: ACCESS_FINE/COARSE_LOCATION (address + coverage, foreground only), POST_NOTIFICATIONS (order updates), VIBRATE. Libraries add INTERNET, network state, CAMERA (support-ticket photo, `support-ticket.js`), READ/WRITE_EXTERNAL_STORAGE (expo-image-picker / file-system on Android ≤ 12), RECEIVE_BOOT_COMPLETED (expo-notifications). Microphone is disabled (`microphonePermission: false`). No background location |
| android:exported | PASS (source) / DEVICE | Razorpay `CheckoutActivity` has no intent-filter (not exported). Expo/notification components declare `exported` themselves. Check the merged manifest after the first EAS build (`apkanalyzer manifest print`) |
| R8 keep rules | PASS | `plugins/withProguardKeepWorkManager` keeps WorkManager/Room/Startup/Razorpay (commit 7c4518e) |
| Account deletion | PASS | In-app: Profile → Account Settings → Delete Account; web: `/account-deletion` |
| Data safety form | Draft | `data-safety.md` |
| versionCode | 2 | bump per upload (EAS `autoIncrement` on production) |
