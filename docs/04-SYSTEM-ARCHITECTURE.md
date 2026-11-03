# System Architecture — Macra Food

## 1. Architectural Philosophy

Macra Food is engineered using a **strictly decoupled 4-tier clean architecture** designed for maintainability, testability, and zero-downtime transition from mock development to production cloud backends.

The architecture strictly enforces **unidirectional data flow**:
```
User Interaction
      │
      ▼
Presentation Layer (Screens & Components)
      │
      ▼
State Layer (Zustand Stores)
      │
      ▼
Service Layer (API Services Stubs)
      │
      ▼
Repository Layer (Abstraction with Cache & Fallback)
      │
      ▼
Data Provider (Mock Data Engine ◄──► Future REST API)
```

---

## 2. Layer Definitions

### 2.1 Presentation Layer (`src/app/` & `src/components/`)
- **Screens (`src/app/`)**: 44 route screens organized by domain. Screens are purely presentational orchestrators. They **never** import mock data directly; all data is requested via Repositories or Zustand stores.
- **Common Components (`src/components/common/`)**: 6 core reusable UI primitives:
  - `AppHeader.js`: Responsive top navigation with location display, search bar, and cart count.
  - `BottomNav.js`: Mobile tab bar with badge counts and active indicator.
  - `DesktopFooter.js`: Comprehensive footer with brand narrative, newsletter, and legal links.
  - `ProductCard.js`: High-conversion dish card with image, dietary badge, price, and add-to-cart handler.
  - `KitchenBanner.js`: Cloud kitchen status banner displaying delivery ETA and prep radius.
  - `StatusBadge.js`: Standardized colored chip for order and payment statuses.

### 2.2 State Layer (`src/store/`)
Zustand stores maintain reactive client-side state with automatic synchronization to `AsyncStorage`:
- `useCustomerStore.js`: Customer identity, active session token, saved addresses, active delivery address, assigned kitchen, and user preferences.
- `useCartStore.js`: Active kitchen constraint, item items array, customization choices, coupon state, and billing breakdowns.
- `useNotificationStore.js`: In-app notification queue, unread counters, and mark-as-read mutations.

### 2.3 Service Layer (`src/services/api/`)
- Centralized Axios instance (`apiClient.js`) configured with:
  - Base URL: `https://api.macrafood.com/v1`
  - Timeout: 15,000 ms
  - Request Interceptor: Automatically injects `Authorization: Bearer <token>` from `useCustomerStore`.
  - Response Interceptor: Catches `401 Unauthorized` to trigger session eviction and redirection to login.
- 11 Domain Service modules exposing semantic asynchronous methods (e.g., `orderService.createOrder()`, `paymentService.initiatePayment()`).

### 2.4 Repository Layer (`src/repositories/`)
- Acts as the single source of truth for all data retrieval.
- Evaluates the global environment flag `ENV.useMocks`:
  ```javascript
  if (!ENV.useMocks) {
    return await apiService.fetchData();
  }
  return await mockDataHandler();
  ```
- Simulates realistic production conditions by injecting 200–500ms network latency via `delay()` helper functions.

---

## 3. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client Application
        subgraph Views [Presentation Layer]
            Screens[44 Route Screens]
            Components[Common UI Primitives]
        end

        subgraph State [State Management]
            ZustandStores["Zustand Stores (Cart, Customer, Notifications)"]
        end

        subgraph Services [Service Layer]
            APIClient[Centralized Axios Client]
            ServiceStubs[11 Domain API Services]
        end

        subgraph Repositories [Repository Layer]
            Repos[12 Domain Repositories]
        end

        subgraph Storage [Local Persistence]
            AsyncStorage[AsyncStorage Engine]
        end
    end

    subgraph Backend Infrastructure
        MockEngine[Mock In-Memory DB & Delay Generator]
        FutureAPI[Future REST / WebSocket API Gateway]
    end

    Screens --> Components
    Screens --> ZustandStores
    Screens --> Repos
    ZustandStores <--> AsyncStorage
    Repos --> ServiceStubs
    ServiceStubs --> APIClient
    Repos -.->|ENV.useMocks = true| MockEngine
    APIClient -.->|ENV.useMocks = false| FutureAPI
```
