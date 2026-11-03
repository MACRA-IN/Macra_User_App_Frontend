# Application Architecture — Macra Food

## 1. Architectural Patterns & Core Principles

The Macra Food customer application is structured according to the **Clean Layered Architecture** paradigm, ensuring separation of concerns, testability, and clear boundaries between user interface, client state, business logic, and network communications.

### Key Architectural Tenets:
1. **Separation of Presentation and Data Access**: Screens and UI components are strictly isolated from mock data or remote network transport details. All queries pass through Repositories.
2. **Unidirectional Data Flow**: Data flows downwards via props, context, and store selectors; actions flow upwards via callbacks and store dispatcher methods.
3. **Repository Pattern as an Anti-Corruption Layer**: Repositories abstract the underlying data source (`ENV.useMocks`), allowing future backend integrations without modifying a single line of UI presentation code.
4. **Resilient Local Persistence**: State that must survive application restarts (authentication session, active delivery address, kitchen assignment, uncommitted cart) is automatically persisted to `AsyncStorage`.

---

## 2. Layer-by-Layer Technical Specification

```
┌────────────────────────────────────────────────────────┐
│                   Presentation Layer                   │
│   (44 Route Screens + 6 Reusable Design Primitives)    │
└───────────────────────────┬────────────────────────────┘
                            │ Dispatches User Actions
                            ▼
┌────────────────────────────────────────────────────────┐
│                      State Layer                       │
│    (Zustand Stores: Cart, Customer, Notifications)     │
└─────────────┬────────────────────────────┬─────────────┘
              │ Calls Repositories         │ Syncs With
              ▼                            ▼
┌───────────────────────────┐ ┌──────────────────────────┐
│     Repository Layer      │ │   Local Storage Engine   │
│ (12 Domain Repositories)  │ │      (AsyncStorage)      │
└─────────────┬─────────────┘ └──────────────────────────┘
              │ Switches based on ENV.useMocks
              ├────────────────────────────┐
              ▼                            ▼
┌───────────────────────────┐ ┌──────────────────────────┐
│      Mock Data Layer      │ │      Service Layer       │
│  (In-Memory DB + Latency) │ │ (Centralized Axios + 11) │
└───────────────────────────┘ └────────────┬─────────────┘
                                           │ HTTPS
                                           ▼
                              ┌──────────────────────────┐
                              │  Future Production REST  │
                              └──────────────────────────┘
```

### 2.1 The Presentation Layer (`src/app/` & `src/components/`)
- Implemented as functional React components leveraging React 19 hooks (`useState`, `useEffect`, `useMemo`, `useCallback`).
- Screen components consume Zustand store hooks to bind UI to reactive state slices.
- Layouts are governed by the Expo Router Stack in `src/app/_layout.js`, ensuring native transitions on mobile and responsive wrappers on web.

### 2.2 The State Layer (`src/store/`)
- Built with **Zustand 5.0.3**, offering lightweight, hook-based stores without the boilerplate of Redux or the context-rerender performance penalties of React Context.
- Stores are organized into domain slices:
  - `useCustomerStore`: Authentication state, user profile, saved addresses, active delivery address, and assigned kitchen.
  - `useCartStore`: Line items, item customizations, active kitchen lock, coupon state, and billing totals.
  - `useNotificationStore`: Notification item queue, unread counters, and dismissal mutations.

### 2.3 The Repository Layer (`src/repositories/`)
- 12 dedicated repositories provide clean asynchronous interfaces:
  - `authRepository.js`
  - `locationRepository.js`
  - `kitchenRepository.js`
  - `catalogueRepository.js`
  - `cartRepository.js`
  - `orderRepository.js`
  - `paymentRepository.js`
  - `profileRepository.js`
  - `addressRepository.js`
  - `notificationRepository.js`
  - `supportRepository.js`
  - `couponRepository.js`
- Every repository method inspects `ENV.useMocks`. If `true`, it queries `src/repositories/mock/mockData.js` and invokes `delay(300)` to mimic network latency. If `false`, it delegates to the corresponding service in `src/services/api/`.

### 2.4 The Service Layer (`src/services/api/`)
- Powered by a configured **Axios** instance (`apiClient.js`).
- Implements an authorization request interceptor to inject `Authorization: Bearer <token>`.
- Standardizes response envelopes:
  ```json
  {
    "success": true,
    "data": { ... },
    "error": null,
    "timestamp": "2026-10-31T01:00:00Z"
  }
  ```
