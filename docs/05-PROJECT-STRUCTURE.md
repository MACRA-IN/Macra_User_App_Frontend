# Project Structure & File Conventions — Macra Food

This document outlines the directory structure, file naming patterns, and organizational conventions of the Macra Food codebase.

---

## 1. Directory Tree Overview

```
Macra_User_Frontend/
├── .expo/                       # Expo development cache and artifacts
├── assets/                      # Application assets (icons, splash, fonts)
│   ├── icon.png                 # Main app icon
│   ├── splash-icon.png          # Splash screen illustration
│   ├── favicon.png              # Web favicon
│   └── adaptive-icon.png        # Android adaptive foreground icon
├── dist_test/                   # Production multiplatform export validation build
├── docs/                        # Complete technical documentation suite (80 files)
├── src/                         # Application source code
│   ├── app/                     # Expo Router file-system routes (46 files)
│   ├── components/              # UI components
│   │   └── common/              # 6 Core reusable design system components
│   ├── config/                  # Global configuration (env.js, billingConfig.js)
│   ├── repositories/            # 12 Repositories + mock database engine
│   │   └── mock/                # In-memory mock database & generators
│   ├── services/                # Business services and API clients
│   │   └── api/                 # Centralized Axios client and 11 service stubs
│   ├── store/                   # Zustand global state slices
│   ├── theme/                   # Macra Design System design tokens
│   └── utils/                   # Shared utility functions (formatting, validation)
├── app.json                     # Expo application manifest
├── babel.config.js              # Babel transpiler configuration
├── package.json                 # Project dependencies and script declarations
├── test-runner.js               # Standalone 47-test automated verification suite
└── README.md                    # Project quickstart and developer guide
```

---

## 2. Detailed Directory Breakdown

### `src/app/` (Routing Layer)
Contains 46 route files following Expo Router file-based conventions:
- `_layout.js`: Root stack navigator, screen options, global modal configurations.
- `index.js`: Initial application entry point; verifies auth session and redirects to onboarding or home.
- `home.js`: Central food dashboard.
- `cart.js`, `checkout.js`, `payment-methods.js`, `payment-success.js`: End-to-end checkout pipeline.
- `order-tracking.js`, `order-history.js`, `order-details.js`: Order lifecycle and status tracking.
- `profile.js`, `addresses.js`, `support.js`: Customer account and self-service.

### `src/components/common/` (Component Layer)
Reusable primitives shared across multiple views:
- `AppHeader.js`: Top navigation bar with dynamic title, location pill, search icon, and animated cart count badge.
- `BottomNav.js`: Bottom tab bar featuring active route indicators and spring-animated icon transitions.
- `DesktopFooter.js`: Responsive footer with multi-column layout for desktop and tablet screens.
- `ProductCard.js`: High-conversion dish card supporting image zoom hover, dietary icons, and customization tags.
- `KitchenBanner.js`: Prominent status banner displaying the assigned cloud kitchen, operating status, and delivery time.
- `StatusBadge.js`: Status tag rendering colors based on order and payment states.

### `src/config/` (Configuration Layer)
- `env.js`: Application environment variables:
  ```javascript
  export const ENV = {
    apiUrl: 'https://api.macrafood.com/v1',
    useMocks: true,
    environment: 'development',
    version: '1.0.0',
  };
  ```
- `billingConfig.js`: Centralized business constants for GST rate (5%), delivery thresholds (₹500), and tiered packaging charges.

### `src/theme/` (Design System Tokens)
- `colors.js`: Color palette tokens: Midnight Navy (`#0B132B`), Charcoal Ink (`#1E293B`), Alabaster (`#F8FAFC`), White (`#FFFFFF`), Royal Saffron (`#D97706`), Warm Coral (`#E11D48`), Subtle Mint (`#059669`).
- `typography.js`: Font families, font weights, size scale (10px to 36px), and line heights.
- `spacing.js`: 8-point harmonic spacing grid (`xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`, `xxl: 48`).
- `radius.js`: Border radius tokens (`sm: 4`, `md: 8`, `lg: 12`, `xl: 16`, `full: 9999`).
- `shadows.js`: Cross-platform elevation and shadow definitions.
- `motion.js`: Animation timings (150ms to 400ms) and easing curves.

---

## 3. Coding & Architectural Conventions

1. **File Naming**: Kebab-case for routes (`order-tracking.js`, `find-neighbourhood.js`), PascalCase for components (`ProductCard.js`), and camelCase for services, stores, and repositories (`useCartStore.js`, `orderRepository.js`).
2. **Platform Handling**: Use `Platform.select` or `Platform.OS === 'web'` for platform-specific adaptations without splitting into `.web.js` unless necessary.
3. **Responsive Breakpoints**:
   - `MOBILE`: $< 768\text{px}$
   - `TABLET`: $768\text{px} - 1023\text{px}$
   - `DESKTOP`: $\ge 1024\text{px}$
   - `WIDE`: $\ge 1280\text{px}$
