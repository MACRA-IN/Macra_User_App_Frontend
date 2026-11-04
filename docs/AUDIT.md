# Macra User Frontend — Comprehensive Audit & Architecture Plan (Phase 1)

Date: 2026-11-04  
Author: Senior React Native / Expo Design-Systems Architect  
Scope: `Macra_User_Frontend` (Read-Only Audit)

---

## 1. Executive Summary & Verification of Project Facts

We audited the codebase against the reported project facts. Below is the factual verification table:

| Dimension | Reported State | Actual Verified State | Status |
|---|---|---|---|
| **Framework** | React Native 0.88.1, Expo ~58.0.22, React 19.3.0 | Exactly matches `package.json` and installed packages in `node_modules` | Verified |
| **Routing** | Expo Router ~58.0.29 in `src/app` | 46 routes under `src/app/` actively bundled by Metro | Verified |
| **Web** | `react-native-web ^0.21.4`, `react-dom 19.3.0` | Successfully exported to `dist/` via `npx expo export --platform web` | Verified |
| **State** | Zustand ^5.0.16 | Active stores in `src/store/` (`useCartStore`, `useCustomerStore`, `useNotificationStore`) | Verified |
| **Language** | JavaScript (ES6+/JSX) | **Zero `.ts` or `.tsx` files in `src/`**. 100% JavaScript | Verified |
| **Git Repo** | Reported as "NOT in Git" | **A `.git` repository ALREADY EXISTS** on branch `main` (ahead of origin by 11 commits) | Discrepancy Flagged |
| **CI / Lint Tooling** | ESLint, Prettier, Husky, Commitlint, GitHub Actions | **None exist on disk**. No `.eslintrc`, `.prettierrc`, `.husky`, or `.github/` folder | Missing (Plan for Phase 2) |
| **Node Version** | Reported as "Node 18 or 20+" | **Node 18 & 20 are unsupported by Expo 58/RN 0.88**. Package engines require `>=22.13.0` or `24.x`. Current active Node is `v24.11.0` | Discrepancy Flagged |
| **Emoji Rule** | ZERO emojis in `src/` | **Confirmed 0 emojis** found in all 124 `.js` files in `src/` | Verified Clean |
| **Console Logs** | No stray logs in `src/` | **Confirmed 0 `console.log` statements** in `src/` | Verified Clean |
| **Tests** | `test-runner.js` with 48/48 passing | **48/48 tests passing** (`npm test`) | Verified |
| **Lottie Package** | Used for 3-banner carousel | `src/components/common/LottieBanner.js` dynamically requires `lottie-react-native` inside a try/catch, but `lottie-react-native` is **not declared in `package.json`** | Discrepancy Flagged |

---

## 2. Codebase Metrics & Issue Discovery

Our automated AST and regex scan across all 124 JavaScript files in `src/` revealed:

| Metric | Measured Value | Notes & Plan |
|---|---|---|
| Total JS files in `src/` | 124 | Well modularized at domain level, but route files are monolithic |
| Hardcoded Hex Colors outside `src/theme/` | **528 occurrences** | Direct hex colors (`#163E32`, `#F7F5EF`, `#FFFFFF`, `#000000`, etc.) hardcoded in route and component styles instead of referencing `theme.colors` |
| Inline Styles (`style={{ ... }}`) | **140 occurrences across 38 files** | Inline style objects bypassing `StyleSheet.create` |
| Monolithic Route Files | **9 files > 500 lines** | `home.js` (1,365 lines), `order-tracking.js` (1,489 lines), `profile.js` (743 lines), `cart.js` (689 lines), `catalogue.js` (682 lines), etc. contain full screen logic directly in `src/app/` rather than thin route compositions |
| Missing Design Tokens | 2 token files missing | Breakpoints are locally defined in `src/hooks/useResponsive.js`; no central `zIndex.js` |
| Duplicate / Mixed Styling | Medium | Repeated button and card styling across screens rather than using shared UI primitives (`PrimaryButton`, `ProductCard`, `ScreenContainer`) |

---

## 3. Design System Tokens Audit (`src/theme/`)

The design system tokens in `src/theme/` are well-structured but have usage gaps:

### Tokens Present:
* `colors.js`: Complete palette containing Forest (`#163E32`), Emerald (`#04634B`), Canvas (`#F7F5EF`), Card (`#FFFFFF`), Soft Green (`#EAF0E6`), Terracotta (`#E07945`), etc.
* `typography.js`: Font families (`Inter`, `Plus Jakarta Sans`), font weights (`400` to `900`), and size scales (`xs` through `3xl`).
* `spacing.js`: 4-point spacing scale (`xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`, etc.).
* `radius.js`: Standard corner radius tokens (`sm: 6`, `md: 10`, `lg: 16`, `xl: 24`, `pill: 9999`).
* `shadows.js`: Cross-platform elevation/shadow definitions for Android and iOS.
* `motion.js`: Standard transition curves and durations.

### Gaps to Close in Phase 4:
1. **Breakpoints Token**: Add `src/theme/breakpoints.js` (`sm: 0`, `md: 768`, `lg: 1024`, `xl: 1280`) and integrate with `useBreakpoint()`.
2. **Z-Index Token**: Add `src/theme/zIndex.js` (`base: 0`, `card: 10`, `stickyHeader: 100`, `overlay: 500`, `modal: 1000`, `toast: 2000`).
3. **Semantic Text Primitive**: Standardize on `<AppText variant="h1|h2|body|caption|label">` so screens never define raw `fontSize` or `fontWeight`.
4. **Token Enforcement**: Migrate the 528 raw hex occurrences and 140 inline styles to reference `colors.*`, `spacing.*`, and `radius.*`.

---

## 4. Current vs Proposed Folder Tree

### Current State:
```
Macra_User_Frontend/
├── src/
│   ├── app/                  # Monolithic route files (home.js 1365 lines, order-tracking.js 1489 lines)
│   ├── components/
│   │   ├── common/           # Flat list of 17 common components
│   │   └── layout/           # 4 header/nav components
│   ├── features/             # 15 folders containing ONLY index.js re-exporting repositories
│   ├── repositories/         # 13 repositories + mockData.js
│   ├── services/api/         # 12 API service stubs + apiClient.js
│   ├── store/                # 3 Zustand stores
│   ├── hooks/                # useResponsive.js
│   ├── config/               # env.js, billingConfig.js
│   └── theme/                # colors, typography, spacing, radius, shadows, motion
```

### Proposed Target State (Phase 3):
```
Macra_User_Frontend/
├── src/
│   ├── app/                  # THIN ROUTE WRAPPERS ONLY (Preserves all Expo Router routes and test-runner compatibility)
│   │   ├── _layout.js
│   │   ├── home.js           # export default HomeScreen from '@/features/home'
│   │   ├── cart.js           # export default CartScreen from '@/features/cart'
│   │   └── ...
│   ├── components/
│   │   ├── ui/               # Design-system atomic primitives (Block / Modifier / State)
│   │   │   ├── Button/       # PrimaryButton, SecondaryButton, Button.styles.js
│   │   │   ├── Text/         # AppText, Text.styles.js
│   │   │   ├── Card/         # Card, ProductCard, Card.styles.js
│   │   │   ├── Input/        # AppInput, Input.styles.js
│   │   │   ├── Icon/         # AppIcon (100% vector, zero emoji)
│   │   │   ├── Skeleton/     # SkeletonLoader
│   │   │   └── index.js
│   │   ├── layout/           # ScreenContainer, MobileHeader, DesktopHeader, MobileBottomNav, DesktopFooter
│   │   └── common/           # Composed cross-feature widgets (LottieBannerCarousel, EmptyState, AuthSheet)
│   ├── features/             # Self-contained domain modules
│   │   ├── home/             # screens/HomeScreen.jsx, components/, hooks/, index.js
│   │   ├── catalogue/        # screens/CatalogueScreen.jsx, screens/ProductDetailsScreen.jsx, components/, index.js
│   │   ├── cart/             # screens/CartScreen.jsx, components/, index.js
│   │   ├── checkout/         # screens/CheckoutScreen.jsx, components/, index.js
│   │   ├── orders/           # screens/OrdersScreen.jsx, screens/OrderTrackingScreen.jsx, components/, index.js
│   │   ├── location/         # screens/LocationScreen.jsx, components/, index.js
│   │   ├── auth/             # screens/LoginScreen.jsx, screens/OtpScreen.jsx, components/, index.js
│   │   ├── profile/          # screens/ProfileScreen.jsx, components/, index.js
│   │   └── ...
│   ├── theme/                # colors, typography, spacing, radius, shadows, motion, breakpoints, zIndex, index
│   ├── store/                # Cross-feature Zustand stores (useCartStore, useCustomerStore, useNotificationStore)
│   ├── repositories/         # Existing Repository pattern preserved (cartRepository, etc.)
│   ├── services/api/         # Existing API services preserved
│   ├── hooks/                # useResponsive, useBreakpoint
│   ├── config/               # env.js, billingConfig.js
│   └── i18n/                 # Light strings preparation (src/i18n/en.js)
├── assets/                   # images, icons, animations (Lottie JSONs)
├── docs/                     # Documentation suite & baseline screenshots
├── test-runner.js            # Existing 48-test suite maintained 100% GREEN
```

---

## 5. Migration Map (Old Path &rarr; Target Path)

To guarantee zero regression, route paths under `src/app/` will **NOT be deleted or renamed**. Instead, screen implementations will be moved into feature screens, and `src/app/<route>.js` will re-export them cleanly:

| Current Path | Proposed Architecture Migration | Test & Navigation Impact |
|---|---|---|
| `src/app/home.js` (1,365 lines) | Screen logic &rarr; `src/features/home/screens/HomeScreen.jsx`. `src/app/home.js` becomes thin wrapper `export { default } from '@/features/home'` | None. Route `/home` and `test-runner.js` check remain identical |
| `src/app/order-tracking.js` (1,489 lines) | Screen logic &rarr; `src/features/orders/screens/OrderTrackingScreen.jsx`. `src/app/order-tracking.js` becomes thin wrapper | None. Route `/order-tracking` remains identical |
| `src/app/cart.js` (689 lines) | Screen logic &rarr; `src/features/cart/screens/CartScreen.jsx`. `src/app/cart.js` becomes thin wrapper | None. Route `/cart` remains identical |
| `src/app/checkout.js` (529 lines) | Screen logic &rarr; `src/features/checkout/screens/CheckoutScreen.jsx`. `src/app/checkout.js` becomes thin wrapper | None. Route `/checkout` remains identical |
| `src/app/catalogue.js` (682 lines) | Screen logic &rarr; `src/features/catalogue/screens/CatalogueScreen.jsx`. `src/app/catalogue.js` becomes thin wrapper | None. Route `/catalogue` remains identical |
| `src/app/product-details.js` (604 lines) | Screen logic &rarr; `src/features/catalogue/screens/ProductDetailsScreen.jsx`. `src/app/product-details.js` becomes thin wrapper | None. Route `/product-details` remains identical |
| `src/app/login.js`, `otp.js` | Screen logic &rarr; `src/features/auth/screens/LoginScreen.jsx`, `OtpScreen.jsx` | None. Route `/login`, `/otp` remain identical |
| `src/app/location.js` (528 lines) | Screen logic &rarr; `src/features/location/screens/LocationScreen.jsx` | None. Route `/location` remains identical |
| `src/app/profile.js` (743 lines) | Screen logic &rarr; `src/features/profile/screens/ProfileScreen.jsx` | None. Route `/profile` remains identical |
| `src/components/common/PrimaryButton.js` | &rarr; `src/components/ui/Button/PrimaryButton.jsx` + `Button.styles.js` | Backward-compatible re-export in `src/components/common/PrimaryButton.js` |
| `src/components/common/AppText.js` | &rarr; `src/components/ui/Text/AppText.jsx` + `Text.styles.js` | Backward-compatible re-export in `src/components/common/AppText.js` |
| `src/components/common/AppIcon.js` | &rarr; `src/components/ui/Icon/AppIcon.jsx` | Backward-compatible re-export in `src/components/common/AppIcon.js` |

---

## 6. Questions & Clarifications for User Approval

Before proceeding to Phase 2 (Safety Net and Tooling), please clarify and approve:

1. **Git Branching Strategy**:
   * The Git repository is currently on branch `main` (11 commits ahead of `origin/main`).
   * **Question**: Shall we create and switch to branch `refactor/frontend-professionalization` right now from `main`?
2. **Node Version Pinning**:
   * Expo SDK 58 and React Native 0.88 packages strictly declare `node: ^22.13.0 || ^24.3.0 || >=26.0.0`. Node 18 and Node 20 are deprecated/unsupported by this stack.
   * Your machine is currently executing `Node v24.11.0`.
   * **Question**: May we pin `node: ">=22.13.0 <25.0.0"` in `package.json` `engines` and create `.nvmrc` with `22.14.0` (active LTS)?
3. **Lottie Package Declaration**:
   * `LottieBanner.js` dynamically requires `lottie-react-native`. However, `lottie-react-native` is not currently in `package.json` dependencies.
   * **Question**: In Phase 2, should we run `npx expo install lottie-react-native` to add the official Expo SDK 58 compatible version to `package.json` for native Android & iOS builds?
4. **Target Restructuring Approval**:
   * Does the proposed Phase 3 target structure (keeping `src/app/` route files as thin wrappers that re-export feature screens) meet your expectations?
5. **Phase 2 Execution Approval**:
   * Once these questions are clarified, are you ready for us to begin **Phase 2 (Safety net, ESLint, Prettier, Husky, custom style-check scripts, and package scripts)**?

