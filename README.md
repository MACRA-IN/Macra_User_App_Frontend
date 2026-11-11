# Macra Food — Premium Multiplatform Customer Application

[![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020.svg?style=flat&logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88.1-61DAFB.svg?style=flat&logo=react)](https://reactnative.dev)
[![React](https://img.shields.io/badge/React-19.3.0-61DAFB.svg?style=flat&logo=react)](https://react.dev)
[![Zustand](https://img.shields.io/badge/State-Zustand%205.0.16-brown.svg?style=flat)](https://github.com/pmndrs/zustand)
[![Tests](https://img.shields.io/badge/Tests-48%2F48%20Passing-brightgreen.svg?style=flat)](./test-runner.js)
[![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20iOS%20%7C%20Android-black.svg?style=flat)]()
[![Design](https://img.shields.io/badge/Design-Contemporary%20Premium-FF2B85.svg?style=flat)]()

**Macra Food** is a premium, multi-platform direct-to-consumer (D2C) clean food delivery platform built specifically for an integrated cloud-kitchen network. It features automated geofenced cloud kitchen allocation, full macro-nutritional transparency, real-time live order tracking with moving vehicle animations, delivery partner messaging and calling, post-delivery reviews, Swiggy/Zomato-style persistent home tracking, an animated lifestyle OTP verification flow, zero-code dynamic Lottie motion carousels, and a 100% vector-icon design system.

---

## 🌟 Key Application Features

### 1. Contemporary Premium Design System
- **Official Brand Palette**:
  - **Neon Pink (`#FF2B85`)**: Primary brand action, primary CTA button background, vibrant accents.
  - **Snow (`#FFFBFC`)**: Clean, luminous app canvas background.
  - **Pastel Petal (`#FFCAE4`)**: Subtle surfaces, tags, indicators, and chips.
  - **Card Surface (`#FFFFFF`)**: Pure white cards, surfaces, and modals.
  - **Button Typography (`#FFFFFF`)**: Pure white text across all primary buttons (`<PrimaryButton>`).
  - **Solid Black (`#000000`) & Charcoal (`#181516`)**: High-contrast, crystal-clear headings and typography.
- **Standard 402px Container**: Measured for mobile viewports with responsive multi-column expansion across tablets (2-col) and wide desktops (3-4 col).
- **100% Vector Icons**: Pure vector icons via Lucide (`AppIcon`), strictly eliminating emojis across production screens.

### 2. Zero-Code Multi-Slide Lottie Promotional Canopy (`/home`)
- **Seamless Hero Canopy**: 3 Figma-calibrated looping vector animations:
  1. *Your Healthy Start* (50% Off / Code `MACRA50`)
  2. *Build Your Perfect Bowl* (Customizable High Protein)
  3. *Eat Better, Feel Better* (Fresh Balanced Nutrition)
- **Automatic Background Extraction**: Dynamically inspects Lottie vector shapes at runtime to extract exact background fill hex colors with zero hardcoded configs.
- **Adaptive Contrast Header**: Automatically calculates perceived luminance of the active Lottie; displays solid black text (`#000000`) on light/mint motions and pure white text (`#FFFFFF`) on dark midnight navy motions.
- **Instant Scroll-Driven Contrast**: Real-time `onScroll` tracking (`scrollEventThrottle={16}`) updates header contrast and canopy styling immediately upon swipe or slide progression without lag.
- **Transparent Search & VEG Toggle**: Minimalist, transparent search bar and VEG filter with adaptive outline borders for 100% clear background animation visibility.
- **Dual-Filename Auto-Sync**: Built-in asset synchronizer links Figma-exported filenames (`Macra Food - Eat better, feel better.json`) and kebab-case aliases (`macra-eatbetter-lottie.json`) automatically.

### 3. Live Order Confirmation & GPS Tracking (`/order-tracking`)
- **Interactive Road Canvas**: Stylized street grid with a continuous live animated delivery bike navigating between the fulfillment kitchen and the customer's home.
- **Delivery Partner Profile**: First-row rider initials avatar (`RK`), full name (**Rohan Kumar**), verified shield, and dedicated second-row **Message** and **Call** actions.
- **In-App Rider Messaging**: Interactive modal with quick delivery instruction pills (*"Please leave at door"*, *"Ring the bell once"*, *"Call upon arrival"*) plus custom text input and dispatch confirmation.
- **5-Stage Order Progress Timeline**: Vertical timeline stages connecting accepted ticket, chef cooking, packing, out for delivery, and safely delivered, with built-in stage simulation for demoing.
- **Post-Delivery Feedback**: Dual rating system for food quality and delivery partner service (interactive 1–5 stars + compliment chips) with a suggestions/message text box.

### 4. Swiggy & Zomato Style Persistent Home Widget (`/home`)
- **Active Order Floating Widget**: Renders a floating live delivery card at the bottom of the home screen while an order is in progress.
- **Live Glance Metrics**: Real-time status badge (*Out for Delivery · Rohan*, *Cooking Your Meal*), active pulse indicator, ETA countdown pill (`12 mins`), and a dynamic progress bar.
- **One-Tap Re-entry**: Tapping anywhere on the home tracking card takes the user straight to the live tracking screen. Automatically dismisses upon order completion.

### 5. Lifestyle OTP Verification (`/otp`)
- **Pinned Bottom Sheet**: Lifestyle food photography anchored in the upper view with the verification sheet pinned to the bottom.
- **Fluid Animation**: Smooth slide-up (`translateY: 40 → 0`) and fade-in transitions.
- **Cell Inputs**: 4 individual auto-advancing digit boxes, resend countdown timer, number edit link, and development test-code auto-fill pill.

### 6. Automated Cloud Kitchen Assignment & Menu Consistency
- **Geofenced Allocation**: Automatically maps delivery locations in Hyderabad (Madhapur, Hitec City, Gachibowli, Jubilee Hills, Kondapur) to dedicated cloud kitchen hubs.
- **Basket Mismatch Guard**: Detects if an address change points to a different kitchen hub and prompts menu revalidation.

### 7. Basket, Billing & Strictly Online Checkout (`/cart`, `/checkout`)
- **Nutritional Aggregations**: Real-time sum of Calories, Protein, Carbs, and Fats across customized items.
- **Coupons & Billing**: Automated discounts (e.g. `MACRA50`), delivery fees, packaging charges, and GST sample calculations.
- **Strictly Online**: Pre-paid digital transactions (UPI, Cards, NetBanking); Cash on Delivery (COD) is strictly disallowed.

---

## 📸 Verified Multiplatform Screenshots

The repository includes an automated headless Chrome screenshot pipeline (`generate-verified-screenshots.js`) capturing pixel-accurate layouts across viewports:

| Viewport | Dimension | Screen Focus | Captured Proof |
| :--- | :---: | :--- | :--- |
| **Desktop Home** | 1440 × 900 | Canopy Sunburst, Lottie Carousel, 4-Col Dish Grid | [`screenshots/01_desktop_home_1440.png`](./screenshots/01_desktop_home_1440.png) |
| **Desktop Catalogue** | 1440 × 900 | Filterable 4-Col Grid, Macro Capsules | [`screenshots/02_desktop_catalogue_1440.png`](./screenshots/02_desktop_catalogue_1440.png) |
| **Desktop Details** | 1440 × 900 | High-Res Hero Dish, Nutrition Breakdown | [`screenshots/03_desktop_product_details_1440.png`](./screenshots/03_desktop_product_details_1440.png) |
| **Desktop Cart** | 1440 × 900 | Split-Screen Basket, Dynamic Billing | [`screenshots/04_desktop_cart_1440.png`](./screenshots/04_desktop_cart_1440.png) |
| **Mobile Home** | 390 × 844 | Top Canopy, Lottie Carousel, 2-Row Categories | [`screenshots/05_mobile_home_390.png`](./screenshots/05_mobile_home_390.png) |
| **Mobile Catalogue** | 390 × 844 | Single-Column Stream, Category Chips | [`screenshots/06_mobile_catalogue_390.png`](./screenshots/06_mobile_catalogue_390.png) |
| **Mobile Details** | 390 × 844 | Macro Nutrition Cards, Ingredients Chips | [`screenshots/07_mobile_product_details_390.png`](./screenshots/07_mobile_product_details_390.png) |
| **Mobile Cart** | 390 × 844 | Steppers (`+`/`-`), Coupon Saved Badge | [`screenshots/08_mobile_cart_390.png`](./screenshots/08_mobile_cart_390.png) |
| **Mobile Checkout** | 390 × 844 | Delivery Address, Online Payment Summary | [`screenshots/09_mobile_checkout_390.png`](./screenshots/09_mobile_checkout_390.png) |
| **Mobile Tracking** | 390 × 844 | Animated Route, Rider Card, 5-Stage Stepper | [`screenshots/10_mobile_order_tracking_390.png`](./screenshots/10_mobile_order_tracking_390.png) |
| **Tablet Home** | 768 × 1024 | 2-Column Responsive Adaptive Grid | [`screenshots/11_tablet_home_768.png`](./screenshots/11_tablet_home_768.png) |
| **Guest Home Desktop** | 1440 × 900 | Guest Promotional Welcome, TRY50 Offer | [`screenshots/12_guest_home_1440.png`](./screenshots/12_guest_home_1440.png) |
| **Guest Home Mobile** | 390 × 844 | Mobile Guest Home Discovery & Banner | [`screenshots/13_guest_home_390.png`](./screenshots/13_guest_home_390.png) |
| **Mobile Login** | 390 × 844 | Lifestyle Gourmet Hero, Phone Input, White CTA | [`screenshots/14_mobile_login_390.png`](./screenshots/14_mobile_login_390.png) |
| **Mobile Profile** | 390 × 844 | Swiggy/Zomato Style Profile, Quick Actions | [`screenshots/15_mobile_guest_profile_390.png`](./screenshots/15_mobile_guest_profile_390.png) |
| **Mobile Splash** | 390 × 844 | Animated Assembling Macra Logo | [`screenshots/16_mobile_splash_assembling_390.png`](./screenshots/16_mobile_splash_assembling_390.png) |

---

## 📚 Technical Documentation Suite

A complete technical documentation package is available in the [`docs/`](./docs/00-README.md) directory:

- 📑 **[Phase-by-Phase Implementation Master Guide (PHASES-SUMMARY.md)](./PHASES-SUMMARY.md)**
- 🎨 **[Master Redesign & Interaction Report](./docs/REDESIGN-IMPLEMENTATION-REPORT.md)**
- 📖 **[Master Documentation Index (00-README.md)](./docs/00-README.md)**
- 🎯 **[Project Overview & D2C Business Model](./docs/01-PROJECT-OVERVIEW.md)**
- 📋 **[Business Requirements & Rules Matrix](./docs/02-BUSINESS-REQUIREMENTS.md)**
- 🛠️ **[Complete Technology Stack](./docs/03-TECHNOLOGY-STACK.md)**
- 🏛️ **[System Architecture & Data Boundaries](./docs/04-SYSTEM-ARCHITECTURE.md)**
- 📂 **[Project Structure & File Conventions](./docs/05-PROJECT-STRUCTURE.md)**
- 🗺️ **[Master Route Index (All 44 Screens)](./docs/routes/ROUTE-INDEX.md)**
- 🔌 **[API Client & Service Stubs](./docs/api/API-OVERVIEW.md)**
- 🔄 **[State Management & Data Flow](./docs/architecture/STATE-MANAGEMENT.md)**
- 🎨 **[Design System & Design Tokens](./docs/ui-ux/DESIGN-SYSTEM.md)**
- 🏃 **[Motion & Micro-Interaction Guidelines](./docs/ui-ux/MOTION-AND-ANIMATION.md)**
- 🔤 **[Typography Scale & Spacing Grid](./docs/ui-ux/TYPOGRAPHY-AND-SPACING.md)**
- 🧪 **[48-Test Automated Verification Suite](./docs/testing/TEST-CASE-INVENTORY.md)**
- 🚀 **[Future Backend API Contracts & Schema](./docs/future-backend/PROPOSED-API-CONTRACTS.md)**
- 📊 **[Documentation Coverage & Audit Report](./docs/DOCUMENTATION-COVERAGE-REPORT.md)**

---

## 🏗️ Architecture Overview

Macra Food follows a strict **4-tier layered architecture**:
```
Presentation Layer (44 Screens in src/app/ + Common Primitives)
      │
      ▼
State Layer (Zustand Stores: Cart, Customer, Notifications)
      │
      ▼
Repository Layer (12 Repositories with In-Memory Mock DB & Latency)
      │
      ▼
Service Layer (Centralized Axios Client + 11 Domain API Services)
      │
      ▼
Backend (Mock Engine ◄──► Future REST / WebSocket Microservices)
```

---

## 💻 Quick Start & Development

### 1. Installation
```bash
# Clone the repository
git clone https://github.com/MACRA-IN/Macra_User_App.git
cd Macra_User_App/Macra_User_Frontend

# Install dependencies
npm install
```

### 2. Start Development Server
```bash
# Start Metro bundler (interactive QR code & browser link)
npm start

# Or start directly in web mode
npx expo start --web
```

### 3. Run Automated Verification Tests
```bash
# Executes all 48 unit & integration test suites
npm test
```

### 4. Capture Verified Headless Screenshots
```bash
node generate-verified-screenshots.js
```

---

## 📱 Responsive Breakpoints & Multi-Column Layout

- **Mobile Viewports (< 768px)**: Standard `402px` source constraint (`width: 100%`) with integrated bottom navigation and floating pill widgets.
- **Tablet Viewports (768px – 1023px)**: 2 dishes per row (`width: 50%`) with adaptive spacing.
- **Desktop Viewports (1024px – 1279px)**: 3 dishes per row (`width: 33.333%`), split-screen cart & checkout, full desktop header.
- **Ultra-Wide Screens (≥ 1280px)**: 4 dishes per row (`width: 25%`) with max centered readability container.

---

## 🎨 Design Tokens & Theme

| Token | Hex Value | Role |
| :--- | :--- | :--- |
| **Neon Pink** | `#FF2B85` | Primary action / Primary brand / Primary CTA button background |
| **Snow** | `#FFFBFC` | App background canvas / Surface base |
| **Pastel Petal** | `#FFCAE4` | Subtle surfaces, chips, badges, and accents |
| **Card Surface** | `#FFFFFF` | Food cards, forms & elevated modals |
| **Button Text** | `#FFFFFF` | Pure white text on all primary buttons |
| **Solid Black** | `#000000` | High-contrast headings & primary typography |
| **Body Charcoal** | `#181516` | Main body text |
| **Border Outline** | `#F2D6E3` | Subtle card borders & input outlines |
| **Veg Indicator** | `#16A34A` | Vegetarian dietary symbol & toggle |
| **Critical / Alert**| `#DC2626` | Error states & critical warnings |

---

## 🌐 How to Deploy to Web (EAS Hosting)

The Macra Food frontend is configured for static web export with Single Page Application routing, eliminating 502 Bad Gateway proxy errors on EAS Hosting.

### 1. Build Static Web Assets
```bash
# Export optimized static web bundle into dist/
npx expo export -p web
```

### 2. Test the Web Build Locally
```bash
# Serve the exported static bundle to verify HTTP 200 responses
npx serve dist -l 5000
```

### 3. Deploy to EAS Hosting
```bash
# Deploy the pre-rendered dist/ directory directly to EAS Hosting CDN
npx eas-cli deploy
# Or with EAS CLI:
eas deploy
```

> **Why this fixes the 502 Bad Gateway error:**
> EAS Hosting defaults to looking for a server-side SSR Node.js container if `web.output` is not specified. Since Macra Food is frontend-only with mock service layers (no Node backend), configuring `"web": { "output": "static" }` in `app.json` instructs EAS Hosting to serve the static bundle directly from the edge CDN without starting an unnecessary server process.

---

## 📱 How to Build and Install Android EAS Development Build

Expo Go cannot reliably run native Google Maps cloud styling, native Firebase Cloud Messaging, or background geofencing. Follow these steps to build a real Android APK:

### 1. Install EAS CLI and Authenticate
```bash
npm install -g eas-cli
eas login
```

### 2. Build Android APK (Internal Distribution)
```bash
# Build standalone installable APK using the preview profile (recommended for quick testing):
eas build --platform android --profile preview

# Or build the custom development client (expo-dev-client) for live debugging:
eas build --platform android --profile development
```

### 3. Install on Device
- Once EAS completes the build, it outputs a download link or QR code.
- Download the `.apk` file directly on your Android phone and tap **Install**.
- If prompted, allow "Install unknown apps" from your browser or file manager.

---

## 🔄 How to Toggle Mock Mode (`EXPO_PUBLIC_USE_MOCKS`)

Macra Food uses a clean Service Interface architecture with two implementations for every domain (Auth, Addresses, Zones, Orders, Rider, Notifications).

In `.env` or in your build configuration:
```env
# Use client-side mock implementations (No backend required)
EXPO_PUBLIC_USE_MOCKS=true

# Connect to real production backend and Firestore APIs
EXPO_PUBLIC_USE_MOCKS=false
```

When `EXPO_PUBLIC_USE_MOCKS=true`:
- OTP login accepts `123456` in development mode.
- Delivery zones are loaded from local geofenced polygons.
- Orders and live rider movement simulate dynamically.

---

## 🛠️ Backend Developer Hand-Off (`BACKEND_CONTRACT.md`)

Macra Food frontend is 100% prepared to connect to a real backend without rewriting a single screen.
All endpoints, payload schemas, Firestore collections, and validation rules are documented in:
👉 **[`BACKEND_CONTRACT.md`](./BACKEND_CONTRACT.md)**

Key backend responsibilities:
1. **Indian DLT SMS Gateway**: Send real transactional OTPs using approved DLT entity and template IDs (never send SMS from client app).
2. **Order Placement Validation**: Re-validate point-in-polygon delivery zone checks server-side (cannot trust client GPS alone).
3. **Rider Assignment & FCM Push**: Assign delivery partner upon kitchen acceptance and dispatch FCM pushes via Firebase Admin SDK.

---

## 🍎 iOS Status & Push Notification Note

- **Status**: `BLOCKED until Apple Developer account is active`.
- **Prepared Code**: All iOS configurations (`UIBackgroundModes: ["remote-notification"]`, `NSLocationTemporaryUsageDescriptionDictionary: { DeliveryDoorstep: ... }`, and APNs token listener abstractions) are fully implemented in `app.json` and `src/services/notifications/notificationService.js`.
- **Activation**: As soon as an Apple Developer Team ID and provisioning profiles are configured in EAS, run `eas build --platform ios` to generate the TestFlight or IPA build.

---

## 📄 License
Proprietary & Confidential — © 2026 Macra Food Technologies. All rights reserved.
