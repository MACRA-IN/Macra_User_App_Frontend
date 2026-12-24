# Location picker map: setup and device test checklist

The "Pin delivery spot" screen (`src/app/location-pin.js`) shows a native Google map
(`src/components/map/NativeMapView.js`, react-native-maps with `PROVIDER_GOOGLE`) on
Android and iOS. The old Leaflet map in a WebView (`RealMapView`) stays as the fallback
and is still used on the web.

## When the native map is used

`src/components/map/LocationMapPicker.native.js` picks the native map only when **both**
of these are true:

1. `EXPO_PUBLIC_NATIVE_MAP` is not `false`. It is on by default.
2. The build was made with a Maps key for that platform. `app.config.js` writes this into
   `extra.nativeMaps.android` / `extra.nativeMaps.ios`. On Android, a Google map with no
   key crashes when it opens, so a build without a key keeps the Leaflet map.

To turn the native map off, set `EXPO_PUBLIC_NATIVE_MAP=false` and make a new build.
`EXPO_PUBLIC_*` values are fixed when the bundle is built and `expo-updates` (OTA) is not installed,
so this is not a live kill switch.

## Keys (EAS environment, never in the repo)

| EAS variable | Google API | Restrict to |
| --- | --- | --- |
| `GOOGLE_MAPS_ANDROID_API_KEY` | Maps SDK for Android | Android apps: package `com.macra.food` + the SHA-1 of the **EAS upload key** and the **Play app signing key** |
| `GOOGLE_MAPS_IOS_API_KEY` | Maps SDK for iOS | iOS apps: bundle ID `com.macra.food` |

Google Cloud steps:

1. Google Cloud console → APIs & Services → Library → enable **Maps SDK for Android** and **Maps SDK for iOS**.
2. Credentials → Create credentials → API key, once for Android and once for iOS. Use separate keys from the server's `GOOGLE_MAPS_API_KEY`.
3. Android key → Application restrictions → Android apps → add `com.macra.food` with each SHA-1:
   - `eas credentials -p android` shows the upload key SHA-1.
   - Play Console → App integrity → App signing shows the app signing SHA-1.
4. Android key → API restrictions → only Maps SDK for Android.
5. iOS key → Application restrictions → iOS apps → `com.macra.food`; API restrictions → only Maps SDK for iOS.
6. Add both values with `eas env:create`, as type "secret" or "sensitive", for the preview and production environments.
7. Make a new native build (`eas build`). The key is compiled in, so an OTA update is not enough.

**Pricing:** check current Google Maps Platform pricing for the SKUs used before release:
- Mobile Native Dynamic Maps: map loads.
- On the server: Places Text Search (`/geo/search`) and Geocoding (`/geo/reverse`).

Prices and free tiers change. Look at the current price list and set budget alerts in Cloud Billing.

## Device checklist

Test on one low-end Android phone (2-3 GB RAM), one recent Android phone and one iPhone.
Use a release-like build (`preview` profile), not Expo Go.

- [ ] Pan and zoom are smooth, with no stutter while dragging. The pin lifts on drag and drops on release.
- [ ] No grey or empty tiles after panning fast and zooming in to building level (zoom 18-20).
- [ ] After you stop moving, the address updates within about 600 ms. The old address stays visible meanwhile, with only the thin loading line; nothing blanks or jumps.
- [ ] Dragging back to a spot you already visited updates instantly from the cache.
- [ ] A fast drag, stop, then drag again shows the address for the **last** spot only, with no flicker of the earlier one.
- [ ] "My location" button: the map jumps to the last known position at once, then corrects itself if the fresh fix is more than 15 m away.
- [ ] Permission denied: the "Location permission is off" notice appears with a working **Settings** button, and the pin can still be moved.
- [ ] GPS switched off: the "Device location is turned off" notice appears. On Android, the system dialog to turn it on may appear first.
- [ ] No fix within 8 s (indoors or airplane mode): the "Couldn't find your location" notice appears.
- [ ] Offline: the map shows cached tiles or a plain background, address lookup fails quietly and keeps the last address, and nothing crashes. Lookups recover after reconnecting.
- [ ] Address inside a delivery zone: Confirm works and the kitchen name and ETA are right.
- [ ] Address outside every zone: the "We don't deliver here yet" banner shows.
  - New address: Confirm stays enabled and leads to the "request a Macra Pod" flow, as before.
  - Editing a saved address: Confirm is disabled.
- [ ] Search: typing fast sends one request about 300 ms after you stop. Picking a result animates the map there and updates the address once.
- [ ] Rotation and tilt gestures do nothing. There is no Google toolbar on marker tap.
- [ ] With `EXPO_PUBLIC_NATIVE_MAP=false` the Leaflet map is back and works as before.

## Follow-ups (not changed in this batch)

- `src/components/common/MiniMapView.js` and `src/components/common/LiveTrackingMap.js` still use
  the unofficial `mt{s}.google.com/vt` tiles in a WebView, which is against Google's terms. Move them to
  react-native-maps after this picker is verified on devices. The web fallback `RealMapView` uses the
  same tiles.
- Search uses the server's Places **Text Search**, which returns coordinates directly. Session tokens only
  apply to Places **Autocomplete** + Place Details. Switching `/geo/search` to Autocomplete (New) with a
  session token per search session could cut search cost. It is a backend and billing change, so decide it
  together with the pricing check above.
