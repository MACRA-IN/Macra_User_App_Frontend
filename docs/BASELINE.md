# Macra User Frontend — Baseline Report (Phase 1)

Date: 2026-11-04  
Environment: Windows (PowerShell)  
Working Directory: `e:\Macra_User_App\Macra_User_Frontend`  

---

## 1. Baseline System & Tooling

| Item | Value | Verification Source |
|---|---|---|
| **Node.js** | `v24.11.0` | `node -v` |
| **npm** | `11.11.0` | `npm -v` |
| **Expo Engines** | `node: ^22.13.0 \|\| ^24.3.0 \|\| ^26.0.0 \|\| >=27.0.0` | `node_modules/expo/package.json` |
| **React Native Engines** | `node: ^22.13.0 \|\| ^24.3.0 \|\| >= 26.0.0` | `node_modules/react-native/package.json` |
| **Git Repository** | Initialized, on branch `main` (ahead of `origin/main` by 11 commits) | `git status` |
| **Package Lock** | `package-lock.json` present and committed | Local filesystem |
| **Audit Status** | `found 0 vulnerabilities` | `npm audit --offline` |

---

## 2. Test Suite Baseline

* **Command**: `npm test` (`node test-runner.js`)
* **Status**: **48/48 tests passed (100% GREEN)**
* **Coverage Highlights**:
  * Config & Environment (Hyderabad default city)
  * Billing abstraction and demo calculations
  * Design System tokens & backward-compatible aliases
  * 3-Banner Lottie Carousel integrity (1024x1024 structure)
  * Repositories (Auth, Kitchen, Location, Catalogue, Payment, Order)
  * Zustand Stores (`useCartStore`, `useCustomerStore`, `useNotificationStore`)
  * Route rendering (all 46 route components render without crashing)
  * Geofenced kitchen assignment and basket mismatch guard
  * Strict online-only payments (COD strictly disallowed)
  * Zero emojis in `src/` (100% vector icons via `AppIcon`)

---

## 3. Platform & Build Baseline

* **Web Export**: `npx expo export --platform web`
  * **Result**: **SUCCESS** (0 errors)
  * Bundled 49 route bundles and 24 assets into `dist/`
* **Dependency Compatibility**: `npx expo install --check`
  * **Result**: **All dependencies match Expo SDK 58.0.22**
* **Native Architecture**:
  * `newArchEnabled: true` in `app.json`
  * Android package: `com.macra.food`
  * iOS bundle identifier: `com.macra.food`

---

## 4. Visual Baseline References (`docs/baseline-screenshots/`)

The following 16 visual baselines have been captured and archived in `docs/baseline-screenshots/`:

1. `01_desktop_home_1440.png` — Desktop Home (1440px): Canopy sunburst, 3D coupon, 4-col dish grid
2. `02_desktop_catalogue_1440.png` — Desktop Catalogue (1440px): Filterable 4-col grid, macro capsules
3. `03_desktop_product_details_1440.png` — Desktop Product Details (1440px): Hero dish, nutrition breakdown
4. `04_desktop_cart_1440.png` — Desktop Cart (1440px): Split-screen basket, dynamic billing
5. `05_mobile_home_390.png` — Mobile Home (390px): Sunburst canopy, 3-slide Lottie carousel, black header typography, transparent search bar, 2-row categories
6. `06_mobile_catalogue_390.png` — Mobile Catalogue (390px): Category tabs, dish cards, macro chips
7. `07_mobile_product_details_390.png` — Mobile Product Details (390px): Customization options, nutrition pills
8. `08_mobile_cart_390.png` — Mobile Cart (390px): Basket items, coupon input, bill breakdown
9. `09_mobile_checkout_390.png` — Mobile Checkout (390px): Address card, payment method selector
10. `10_mobile_order_tracking_390.png` — Mobile Order Tracking (390px): Moving bike canvas, 5-stage progress, rider contact
11. `11_tablet_home_768.png` — Tablet Home (768px): 2-column responsive layout
12. `12_guest_home_1440.png` — Desktop Guest Home (1440px)
13. `13_guest_home_390.png` — Mobile Guest Home (390px)
14. `14_mobile_login_390.png` — Mobile Login (390px): Phone input, OTP entry trigger
15. `15_mobile_guest_profile_390.png` — Mobile Guest Profile (390px)
16. `16_mobile_splash_assembling_390.png` — Mobile Splash Assembling Animation (390px)

