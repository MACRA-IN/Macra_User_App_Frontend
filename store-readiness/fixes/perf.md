# B0-4 Android Performance & Smoothness Report

## Measurement status
- **Live device profiling (`adb shell dumpsys gfxinfo`, `am start -W`, Hermes sampling profile):** **Not verified in this session** — `adb devices` reported no attached device at audit time.
- Exact commands to run on the connected Android phone after building the preview APK are listed in `DEVICE-TEST.md`.

## Proven bottlenecks found & fixed (`688af29`, `a0b0a3b`)
1. **Unreferenced oversized Lottie JSON assets (`a0b0a3b`):** Deleted 2 git-tracked dead JSONs totaling **6,259.3 KB (~6.2 MB)**:
   - `assets/Macra · Your healthy start.json` (5,535.9 KB, 0 repo refs)
   - `assets/Macra Food — Eat better, feel better.json` (723.4 KB, 0 repo refs)
   - Kept `assets/Macra splash.json` (699.5 KB, 1 repo ref).
2. **`AppText` unmemoized (`688af29`):** Wrapped `AppText` in `React.memo` to avoid redundant JS-thread `StyleSheet.flatten()` work across hundreds of text nodes on Home re-renders.
3. **Stack `freezeOnBlur: true` (`688af29`):** Enabled in `src/app/_layout.js` so background screens stop re-rendering under tracking/cart/modals.
4. **Metro `inlineRequires: true` (`688af29`):** Enabled in `metro.config.js` to speed up cold start.
5. **Home active-order polling `AppState` guard (`688af29`):** The 10 s `refreshActiveOrder()` interval now pauses when the app is backgrounded on native.

## Remaining high-impact perf items (recommended next PR)
1. **Home `LottieBanner` WebViews (`LottieBanner.js`, `LottieBannerCarousel.js`):** Currently mounts up to 3 persistent looping `react-native-webview` Chromium players with synchronous `JSON.stringify(0.7–1.4 MB)` — biggest single source of Android scroll jank. Migrate to `lottie-react-native` or static WebP/PNG banners, or unmount off-screen slides.
2. **Whole-store Zustand subscriptions:** ~30+ screens (including `home.js:70,77`) call `useCustomerStore()` / `useCartStore()` with no selector (`useShallow` not used anywhere).
3. **Home `ScrollView.map` + unmemoized `ProductCard` + `StaggerItem`:** Replace with `FlatList` / `SectionList` and `React.memo(ProductCard)`.
4. **`LottieBannerCarousel` `onScroll` → `setActiveCampaign`:** Move to `onMomentumScrollEnd` so swiping does not re-render all of `HomeScreen`.
5. **Switch product/category images to `expo-image`** with `cachePolicy="memory-disk"` and compress `macra-splash-lottie.json` (2.3 MB) and `food-otp-lifestyle.jpg` (862 KB).
