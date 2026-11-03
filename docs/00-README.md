# Macra Food — Master Technical Documentation

Welcome to the comprehensive technical documentation for the **Macra Food Customer Application** (`Macra_User_Frontend`).

Macra Food is a premium, multi-platform direct-to-consumer (D2C) cloud kitchen platform built with React Native, Expo, and Expo Router. It provides an end-to-end culinary delivery experience featuring automated kitchen allocation, nutrition and allergen transparency, real-time order tracking, and a bespoke design system.

---

## 🗺️ Documentation Directory Map

This documentation suite consists of **80 granular, highly technical specification documents** organized into functional domains:

| Section | Directory | Description | Count |
| :--- | :--- | :--- | :--- |
| **Foundations** | `docs/` | Project overview, business requirements, tech stack, architecture, project structure | 6 files |
| **Architecture** | `docs/architecture/` | Layered design, uni-directional data flow, Expo Router stack, Zustand stores, responsive design | 6 files |
| **Routes** | `docs/routes/` | Complete 46-route inventory, URL parameters, authentication guards, layouts | 7 files |
| **Modules** | `docs/modules/` | Deep-dives into 16 core product features (Auth, Kitchens, Cart, Payments, Tracking, Support) | 16 files |
| **API & Services** | `docs/api/` | Axios client architecture, 11 service stubs, endpoint catalog, error envelope contracts | 14 files |
| **Data & Models** | `docs/data/` | Domain entity schemas, mock data inventory, client-side validation rules, storage policies | 4 files |
| **Business Flows** | `docs/business-flows/` | Kitchen allocation logic, ordering state machine, payment flows, order lifecycle | 7 files |
| **UI/UX & Design** | `docs/ui-ux/` | Design tokens, typography scale, 6 reusable common components, animations, accessibility | 7 files |
| **Testing & QA** | `docs/testing/` | Test strategy, full 47-test inventory, multiplatform export verification, manual QA checklist | 4 files |
| **Deployment** | `docs/deployment/` | Environment configuration, web deployment, EAS Android and iOS build guides | 4 files |
| **Future Backend** | `docs/future-backend/` | Backend requirements, proposed REST/WebSocket contracts, PostgreSQL schema, integration roadmap | 4 files |
| **Audit & Coverage**| `docs/` | Full audit report, metric coverage, traceability matrix | 1 file |

---

## 🚀 Quick Navigation Links

### Core Architectural References
- [REDESIGN-IMPLEMENTATION-REPORT.md](./REDESIGN-IMPLEMENTATION-REPORT.md) — Master Frontend Redesign, Canopy Sunburst, Multi-Column Responsive Grid & Micro-Interactions.
- [01-PROJECT-OVERVIEW.md](./01-PROJECT-OVERVIEW.md) — Mission, cloud kitchen business model, and competitive advantages.
- [04-SYSTEM-ARCHITECTURE.md](./04-SYSTEM-ARCHITECTURE.md) — 4-tier layered architecture (Screen -> Service -> Repository -> Mock/API).
- [architecture/STATE-MANAGEMENT.md](./architecture/STATE-MANAGEMENT.md) — Zustand store slice architecture, persistence, and reactive subscriptions.
- [architecture/RESPONSIVE-ARCHITECTURE.md](./architecture/RESPONSIVE-ARCHITECTURE.md) — Multi-device responsive engine across Mobile, Tablet, Desktop, and Ultra-Wide screens.

### Route & Screen Specifications
- [routes/ROUTE-INDEX.md](./routes/ROUTE-INDEX.md) — Master inventory of all 44 screens and 2 root files.
- [routes/DISCOVERY-ROUTES.md](./routes/DISCOVERY-ROUTES.md) — Dashboard, Catalogue, Search, Categories, Details, and Customization.
- [routes/CART-CHECKOUT-ROUTES.md](./routes/CART-CHECKOUT-ROUTES.md) — Cart, Coupon Application, Address Selection, Review, and Payment States.

### API & Data Contracts
- [api/API-OVERVIEW.md](./api/API-OVERVIEW.md) — Current mock-backed state vs proposed real REST API.
- [api/API-CLIENT.md](./api/API-CLIENT.md) — Axios configuration, authorization bearer interceptor, and 401 handling.
- [data/DATA-MODELS.md](./data/DATA-MODELS.md) — Detailed schema definitions for User, Kitchen, Product, Cart, Order, and Payment.
- [future-backend/PROPOSED-API-CONTRACTS.md](./future-backend/PROPOSED-API-CONTRACTS.md) — Canonical OpenAPI/REST payload contracts for backend engineering.

---

## 📖 Reading Guide by Engineering Role

### For Frontend Developers
1. Start with [05-PROJECT-STRUCTURE.md](./05-PROJECT-STRUCTURE.md) and [04-SYSTEM-ARCHITECTURE.md](./04-SYSTEM-ARCHITECTURE.md).
2. Review [ui-ux/DESIGN-SYSTEM.md](./ui-ux/DESIGN-SYSTEM.md) and [ui-ux/REUSABLE-COMPONENTS.md](./ui-ux/REUSABLE-COMPONENTS.md).
3. Read [routes/ROUTE-INDEX.md](./routes/ROUTE-INDEX.md) and the respective module guides under `docs/modules/`.

### For Backend Engineers
1. Study [future-backend/BACKEND-REQUIREMENTS.md](./future-backend/BACKEND-REQUIREMENTS.md) and [future-backend/PROPOSED-API-CONTRACTS.md](./future-backend/PROPOSED-API-CONTRACTS.md).
2. Examine [data/DATA-MODELS.md](./data/DATA-MODELS.md) and [future-backend/DATABASE-SCHEMA-PROPOSAL.md](./future-backend/DATABASE-SCHEMA-PROPOSAL.md).
3. Inspect [business-flows/KITCHEN-ALLOCATION-LOGIC.md](./business-flows/KITCHEN-ALLOCATION-LOGIC.md) and [business-flows/ORDER-LIFECYCLE.md](./business-flows/ORDER-LIFECYCLE.md).

### For QA & Test Engineers
1. Review [testing/TEST-STRATEGY.md](./testing/TEST-STRATEGY.md) and [testing/TEST-CASE-INVENTORY.md](./testing/TEST-CASE-INVENTORY.md).
2. Execute the verification suite with `npm test`.
3. Follow the test matrices in [testing/QA-CHECKLIST.md](./testing/QA-CHECKLIST.md).

---

## ⚡ Current Implementation Status

| Component | Status | Implementation Details |
| :--- | :--- | :--- |
| **UI Framework** | Complete | React 19.1.0, React Native 0.88.0, Expo SDK 58 |
| **Navigation** | Complete | Expo Router 54.0.28 Stack Navigation (44 screens) |
| **State Management** | Complete | Zustand 5.0.3 (`useCartStore`, `useCustomerStore`, `useNotificationStore`) |
| **Data Layer** | Mock-Backed | 12 Repositories with simulated latency and persistent storage |
| **API Client** | Ready | Axios client with JWT bearer interceptors and 11 service stubs |
| **Multiplatform** | Verified | Zero-error export on Web, iOS (Hermes), and Android (Hermes) |
| **Test Suite** | Passing | 47 / 47 automated tests passing |
