# Project Overview — Macra Food

## 1. Executive Summary

**Macra Food** is a premium, technology-first direct-to-consumer (D2C) food delivery platform engineered specifically for an integrated cloud-kitchen network. Unlike third-party aggregator marketplaces (such as Swiggy, Zomato, or Uber Eats) that connect customers to independent restaurants, Macra controls its entire culinary, operational, and delivery lifecycle.

Every dish served via the Macra application is prepared in a standardized, brand-owned micro-kitchen, guaranteeing uniform quality, nutritional precision, and predictable delivery times under 30 minutes.

---

## 2. Business Objectives & Value Proposition

### 2.1 The D2C Cloud Kitchen Paradigm
In traditional food delivery marketplaces, customer satisfaction is heavily compromised by restaurant-side variability: inconsistent portion sizes, inaccurate ingredient disclosure, unpredictable prep times, and split-kitchen cart incompatibilities.

Macra resolves these challenges through vertical integration:
1. **Culinary Consistency**: Every menu item adheres to precise recipe specifications, measured macro-nutritional values (calories, protein, carbs, fats), and certified allergen disclosure.
2. **Automated Micro-Kitchen Routing**: Orders are dynamically routed to the nearest micro-kitchen with available capacity and active inventory, optimizing prep-to-dispatch pipelines.
3. **Single-Source Fulfillment**: Customers enjoy a unified menu where all items in an order are prepared simultaneously in a single facility, eliminating staggered arrivals and high multi-restaurant delivery surcharges.
4. **Transparent Nutrition**: Full macro breakdown per dish enables health-conscious customers to track their dietary goals with precision.

---

## 3. Core Product Features

### 3.1 Seamless Customer Onboarding & Authentication
- Passwordless mobile number OTP verification with auto-registration.
- Session persistence via `@macra_auth_token` in AsyncStorage.
- Multi-address wallet supporting GPS auto-detection, address categorization (Home, Work, Other), and landmark instructions.

### 3.2 Intelligent Discovery & Catalogue
- Dynamic category filtering across Healthy Bowls, High Protein, Low Carb, Gourmet Meals, and Beverages.
- Dietary tags including Vegetarian, Non-Vegetarian, Vegan, and Chef's Specials.
- Multi-option product customization (Base, Protein, Add-ons, Dressing, Spice Level) with real-time price updates.
- Deep macro-nutritional display showing Calories, Protein, Carbohydrates, and Fats.

### 3.3 Dynamic Cart & Transparent Checkout
- Real-time cart calculations including subtotal, GST (5%), tiered packaging charges, and delivery fee rules.
- Single-kitchen cart constraint enforcement to prevent fulfillment fragmentation.
- Automated promotional coupon application with minimum-order validation.
- Digital-only payment integration (UPI, Credit/Debit Cards, Net Banking) — cash on delivery (COD) is intentionally unsupported.

### 3.4 Real-Time Fulfillment Tracking
- Multi-stage visual order pipeline: `placed` -> `confirmed` -> `preparing` -> `out_for_delivery` -> `delivered`.
- Real-time kitchen dispatch notifications and driver location indicators.
- Seamless one-click re-order with automated price and availability re-validation.

---

## 4. Current Engineering State

The customer frontend is fully built and verified using modern React Native and Expo standards:
- **Language**: 100% ECMAScript Modern JavaScript (TypeScript is deliberately excluded to maintain rapid iteration speeds).
- **Architecture**: Strict 4-tier separation: `Screen` -> `Service` -> `Repository` -> `Mock/API Layer`.
- **Runtime Mode**: Currently operating in **Mock Mode** (`ENV.useMocks = true`) with complete simulated database persistence and asynchronous network delays.
- **Backend Readiness**: All 11 service stubs and the centralized `apiClient.js` Axios wrapper are fully defined with bearer token injection and standard error handling, awaiting backend container deployment.
