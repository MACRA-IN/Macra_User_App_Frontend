# API Layer Overview — Macra Food

## 1. Architectural Role
The API Layer in Macra Food encapsulates all HTTP network requests and provides a standardized contract between the application and backend cloud microservices.

## 2. Current Implementation State
- **Current Mode**: `ENV.useMocks = true` in `src/config/env.js`.
- **Active Data Flow**: Repositories resolve data via `src/repositories/mock/mockData.js` with simulated network delays.
- **Service Stubs**: 11 dedicated API service files exist in `src/services/api/`. Each service defines concrete Axios REST endpoint calls matching the future backend contract.
- **Production Cutover**: Changing `ENV.useMocks` to `false` instantly activates the Axios client against `ENV.apiUrl` without requiring modifications to any UI screens or Zustand stores.
