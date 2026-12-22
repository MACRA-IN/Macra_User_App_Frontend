# iOS Live Activities (v1.1 Plan)

The source files in `plugins/withMacraLiveActivity.js` and `ios-widgets/MacraOrderLiveActivity/` are intentionally kept in the repository, but the plugin and runtime bridge are **disabled for v1.0** (`LIVE_ACTIVITY_ENABLED = false`).

## Why disabled for v1.0
`withMacraLiveActivity.js` copies Swift sources into `ios/MacraOrderLiveActivity/` without adding a real WidgetKit Extension target to `project.pbxproj`, App Group entitlement, matching `CFBundleShortVersionString`/`CFBundleVersion`, or provisioning profile.

## Proper v1.1 integration steps
1. Activate the Apple Developer account and obtain a valid Team ID.
2. Adopt a maintained Expo target plugin (e.g. `@bacons/apple-targets` or Expo's official widget extension support).
3. Create the WidgetKit Extension target with its own bundle ID (`com.macra.food.live-activity`), matching version/build numbers, and shared App Group (`group.com.macra.food`).
4. Re-enable the plugin in `app.json` and flip `LIVE_ACTIVITY_ENABLED = true` in `src/services/notifications/liveActivityService.js`.
5. Provision signing in EAS and test Live Activity start/update/end via APNs push-to-update on a real iPhone running iOS 16.2+ / iOS 26.
