# Technology Stack — Macra Food Frontend

This document provides a comprehensive inventory of all technologies, frameworks, libraries, and toolchains powering the Macra Food customer application.

---

## 1. Core Framework & Runtime

| Component | Package / Tool | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime Environment** | Node.js | v20.x+ | Local development, tooling scripts, testing runner |
| **UI Framework** | React | 19.1.0 | Component rendering, hooks, concurrent features |
| **Mobile Native Framework** | React Native | 0.88.0 | Cross-platform native bridge and core primitives |
| **Application Platform** | Expo | SDK 58 (54.0.28) | Universal runtime, native modules, multiplatform packaging |
| **Routing & Navigation** | Expo Router | 54.0.28 | File-system-based routing with native Stack transitions |
| **JavaScript Standard** | ECMAScript 2024 (ES15) | Modern JS | Clean vanilla JavaScript; no TypeScript compilation overhead |

---

## 2. State Management & Data Layer

| Component | Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Global Client State** | `zustand` | 5.0.3 | Lightweight, hook-based stores (`useCartStore`, `useCustomerStore`, `useNotificationStore`) |
| **Persistent Storage** | `@react-native-async-storage/async-storage` | 2.1.2 | Local persistent cache for auth tokens, active kitchen, cart items, addresses |
| **HTTP Network Client** | `axios` | 1.7.9 | Centralized API client with JWT request/response interceptors |

---

## 3. UI, Icons & Animations

| Component | Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Vector Icons** | `@expo/vector-icons` | 14.1.0 | Ionicons and MaterialCommunityIcons for cohesive iconography |
| **Screen Safe Areas** | `react-native-safe-area-context` | 5.3.0 | Cross-device inset handling (iPhone Dynamic Island, Android notch) |
| **Web Rendering Engine** | `react-native-web` | ~0.20.0 | High-performance DOM rendering for desktop, laptop, and mobile browsers |
| **Native Animation** | React Native Animated | Built-in | 60fps micro-interactions, badge bounces, accordion expansions |

---

## 4. Multiplatform Verification & Testing

| Tool | Purpose | Status |
| :--- | :--- | :--- |
| **Node Test Runner** | `test-runner.js` executing 47 test suites against pure JS code | 100% Passing (47/47) |
| **Hermes Engine** | High-performance JS engine for Android & iOS bundle generation | 3.2 MB optimized bytecodes |
| **Expo Export CLI** | Multi-target production bundling (`npx expo export`) | Verified Web, iOS, Android |
| **Headless Chrome** | Visual regression testing & screen layout verification | 11 validated viewpoints |

---

## 5. Architectural Dependency Graph

```mermaid
graph TD
    subgraph UI Layer
        ExpoRouter[Expo Router 54]
        RNW[React Native Web]
        Safe[Safe Area Context]
        Icons[@expo/vector-icons]
    end

    subgraph State & Logic Layer
        Zustand[Zustand 5.0]
        AsyncStorage[Async Storage]
    end

    subgraph Data & Network Layer
        Axios[Axios 1.7]
        MockRepo[12 Mock Repositories]
        APIServices[11 Service Stubs]
    end

    ExpoRouter --> Zustand
    Zustand --> AsyncStorage
    ExpoRouter --> Safe
    ExpoRouter --> Icons
    Zustand --> MockRepo
    MockRepo --> Axios
    APIServices --> Axios
```
