# Macra Food — Premium Multiplatform Customer Application

[![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020.svg?style=flat&logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88.0-61DAFB.svg?style=flat&logo=react)](https://reactnative.dev)
[![React](https://img.shields.io/badge/React-19.1.0-61DAFB.svg?style=flat&logo=react)](https://react.dev)
[![Zustand](https://img.shields.io/badge/State-Zustand%205.0.3-brown.svg?style=flat)](https://github.com/pmndrs/zustand)
[![Tests](https://img.shields.io/badge/Tests-47%2F47%20Passing-brightgreen.svg?style=flat)](./test-runner.js)
[![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20iOS%20%7C%20Android-black.svg?style=flat)]()
[![Design](https://img.shields.io/badge/Design-Contemporary%20Premium-163E32.svg?style=flat)]()

**Macra Food** is a premium, multi-platform direct-to-consumer (D2C) clean food delivery platform built specifically for an integrated cloud-kitchen network. It features automated geofenced cloud kitchen allocation, full macro-nutritional transparency, real-time live order tracking with moving vehicle animations, delivery partner messaging and calling, post-delivery reviews, Swiggy/Zomato-style persistent home tracking, an animated lifestyle OTP verification flow, and a 100% vector-icon design system.

---

## 🌟 Key Application Features

### 1. Contemporary Premium Design System
- **Figma-Measured Palette**: Deep Forest Green (`#163E32`), Warm Canvas (`#F7F5EF`), Crisp Card (`#FFFFFF`), Soft Green (`#EAF0E6`), Muted Sage (`#59675E`), Body Charcoal (`#183029`), Border Outline (`#E3E6DD`), and Terracotta Accent (`#E07945`).
- **Standard 402px Container**: Measured for mobile viewports with responsive multi-column expansion across tablets (2-col) and wide desktops (3-4 col).
- **100% Vector Icons**: Pure vector icons via Lucide (`AppIcon`), strictly eliminating emojis across production screens.

### 2. Live Order Confirmation & GPS Tracking (`/order-tracking`)
- **Interactive Road Canvas**: Stylized street grid with a continuous live animated delivery bike navigating between the fulfillment kitchen and the customer's home.
- **Delivery Partner Profile**: First-row rider initials avatar (`RK`), full name (**Rohan Kumar**), verified shield, and dedicated second-row **Message** and **Call** actions.
- **In-App Rider Messaging**: Interactive modal with quick delivery instruction pills (*"Please leave at door"*, *"Ring the bell once"*, *"Call upon arrival"*) plus custom text input and dispatch confirmation.
- **5-Stage Order Progress Timeline**: Vertical timeline stages connecting accepted ticket, chef cooking, packing, out for delivery, and safely delivered, with built-in stage simulation for demoing.
- **Post-Delivery Feedback**: Dual rating system for food quality and delivery partner service (interactive 1–5 stars + compliment chips) with a suggestions/message text box.

### 3. Swiggy & Zomato Style Persistent Home Widget (`/home`)
- **Active Order Floating Widget**: Renders a floating live delivery card at the bottom of the home screen while an order is in progress.
- **Live Glance Metrics**: Real-time status badge (*Out for Delivery · Rohan*, *Cooking Your Meal*), active pulse indicator, ETA countdown pill (`12 mins`), and a dynamic progress bar.
- **One-Tap Re-entry**: Tapping anywhere on the home tracking card takes the user straight to the live tracking screen. Automatically dismisses upon order completion.

### 4. Lifestyle OTP Verification (`/otp`)
- **Pinned Bottom Sheet**: Lifestyle food photography anchored in the upper view with the verification sheet pinned to the bottom.
- **Fluid Animation**: Smooth slide-up (`translateY: 40 → 0`) and fade-in transitions.
- **Cell Inputs**: 4 individual auto-advancing digit boxes, resend countdown timer, number edit link, and development test-code auto-fill pill.

### 5. Automated Cloud Kitchen Assignment & Menu Consistency
- **Geofenced Allocation**: Automatically maps delivery locations in Hyderabad (Madhapur, Hitec City, Gachibowli, Jubilee Hills, Kondapur) to dedicated cloud kitchen hubs.
- **Basket Mismatch Guard**: Detects if an address change points to a different kitchen hub and prompts menu revalidation.

### 6. Basket, Billing & Strictly Online Checkout (`/cart`, `/checkout`)
- **Nutritional Aggregations**: Real-time sum of Calories, Protein, Carbs, and Fats across customized items.
- **Coupons & Billing**: Automated discounts (e.g. `MACRA50`), delivery fees, packaging charges, and GST sample calculations.
- **Strictly Online**: Pre-paid digital transactions (UPI, Cards, NetBanking); Cash on Delivery (COD) is strictly disallowed.

---

## 📸 Verified Multiplatform Screenshots

The repository includes an automated headless Chrome screenshot pipeline (`generate-verified-screenshots.js`) capturing pixel-accurate layouts across viewports:

| Viewport | Dimension | Screen Focus | Captured Proof |
| :--- | :---: | :--- | :--- |
| **Desktop Home** | 1440 × 900 | Canopy Sunburst, 3D Coupon, 4-Col Dish Grid | [`screenshots/01_desktop_home_1440.png`](./screenshots/01_desktop_home_1440.png) |
| **Desktop Catalogue** | 1440 × 900 | Filterable 4-Col Grid, Macro Capsules | [`screenshots/02_desktop_catalogue_1440.png`](./screenshots/02_desktop_catalogue_1440.png) |
| **Desktop Details** | 1440 × 900 | High-Res Hero Dish, Nutrition Breakdown | [`screenshots/03_desktop_product_details_1440.png`](./screenshots/03_desktop_product_details_1440.png) |
| **Desktop Cart** | 1440 × 900 | Split-Screen Basket, Dynamic Billing | [`screenshots/04_desktop_cart_1440.png`](./screenshots/04_desktop_cart_1440.png) |
| **Mobile Home** | 390 × 844 | Top Sunburst Canopy, 2-Row Categories, Pill CTAs | [`screenshots/05_mobile_home_390.png`](./screenshots/05_mobile_home_390.png) |
| **Mobile Catalogue** | 390 × 844 | Single-Column Stream, Category Chips | [`screenshots/06_mobile_catalogue_390.png`](./screenshots/06_mobile_catalogue_390.png) |
| **Mobile Details** | 390 × 844 | Macro Nutrition Cards, Ingredients Chips | [`screenshots/07_mobile_product_details_390.png`](./screenshots/07_mobile_product_details_390.png) |
| **Mobile Cart** | 390 × 844 | Steppers (`+`/`-`), Coupon Saved Badge | [`screenshots/08_mobile_cart_390.png`](./screenshots/08_mobile_cart_390.png) |
| **Mobile Checkout** | 390 × 844 | Delivery Address, Online Payment Summary | [`screenshots/09_mobile_checkout_390.png`](./screenshots/09_mobile_checkout_390.png) |
| **Mobile Tracking** | 390 × 844 | Animated Route, Rider Card, 5-Stage Stepper | [`screenshots/10_mobile_order_tracking_390.png`](./screenshots/10_mobile_order_tracking_390.png) |
| **Tablet Home** | 768 × 1024 | 2-Column Responsive Adaptive Grid | [`screenshots/11_tablet_home_768.png`](./screenshots/11_tablet_home_768.png) |
| **Guest Home** | 1440 & 390 | Guest Promotional Welcome, TRY50 Offer | [`screenshots/12_guest_home_1440.png`](./screenshots/12_guest_home_1440.png) |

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
- 🧪 **[47-Test Automated Verification Suite](./docs/testing/TEST-CASE-INVENTORY.md)**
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
cd Macra_User_App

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
# Executes all 47 unit & integration test suites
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
| **Forest Green** | `#163E32` | Action / Primary brand text / Primary CTA buttons |
| **Canvas** | `#F7F5EF` | App background canvas |
| **Card Surface** | `#FFFFFF` | Food cards, forms & elevated modals |
| **Soft Green** | `#EAF0E6` | Timeline container, secondary pills, subtle badges |
| **Muted Sage** | `#59675E` | Secondary body text, subtitles & captions |
| **Body Charcoal** | `#183029` | Main text & titles |
| **Border Outline** | `#E3E6DD` | Subtle card borders & input outlines |
| **Terracotta Accent**| `#E07945` | Kicker tags, highlight pills & warnings |
| **Critical / Alert** | `#9C4524` | Error states & critical warnings |

---

## 📄 License
Proprietary & Confidential — © 2026 Macra Food Technologies. All rights reserved.
