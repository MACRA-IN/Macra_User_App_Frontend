# Batch 4 & Overall Status Report

Generated on `feat/macra-dec24-fixes` (2026-12-24). No code modified in this step; `release/go-live` not reset.

## Status Table — All 15 Items & Batches 0–7

| Item / Batch | Status | Commit / Evidence | Area | VERIFY-ON-DEVICE? |
|---|---|---|---|---|
| Batch 0 — Baseline, asset dedup, splash, Razorpay audit | PARTIAL | Prep + `c32dc4a` (splash wordmark) | App | Yes (Android 12+ circle mask) |
| Batch 1 (1, 1b, 1c, 1d, 1e) — Session 30d sliding, refresh replay grace, lost-response recovery, `select`+`include` fix, `installGuardPromise` | DONE | `4e0d83a` (1c), `a509225` (1d-1), `85/85` userserver tests pass | Backend + App | Yes (reinstall / cold start) |
| Batch 2 / 2b — Brand palette `#FF2D8D`, `MACRA` name, `@macra.in` emails, font contrast | DONE | App `b2b` / `f9328cd`; `70/70` tests pass | Backend + App | Yes |
| Batch 3 / 3b / 3c / 3d / 3e — Keyboard, safe area, Delete Account + anonymisation across `userserver`, `macra-server`, `macra-rider` | DONE | Applied & verified in Neon + VM | Backend + App | Yes (Android 14/15/16 keyboard) |
| Batch 4 — Item 3: "Live ETA" replaced by ETA range (`eta..eta+band`) | DONE | `Macra_User_App/src/app/home.js:140-142`, `cart.js:32,85,101,111`, `orders/eta.js:419,579,693` | Backend + App | Yes |
| Batch 4 — Item 4: Road-distance `TWO_WHEELER` coverage (`2,000 m`, `TRAFFIC_UNAWARE`, fail-closed, 24h 5-dec cache, retry, shadow mode) | PARTIAL (flag default `false`) | `954188c`, `e758aba`, `36779c8`; `74/74` tests pass | Backend + Admin | Yes (shadow logs + flip flag) |
| Batch 4 — Item 12: Closed kitchen ("Kitchen is currently closed" + `opensAt`, `409 KITCHEN_CLOSED`, Proceed to Pay disabled) | DONE | Backend `orders/service.js:359,424`, `payments/service.js:155`; App `cart.js:78,376`, `kitchenStatus.js:7-34`, `home.js:631-632` | Backend + App | Yes |
| Batch 4 — Admin `AppSetting` `delivery.eta` knobs UI | NOT STARTED | No match in `Macra_Admin_Frontend/app/(admin)/settings/index.jsx` | Admin | No |
| Batch 4 — Calibration SQL & docs | DONE | `macra-server/scripts/eta-calibration.sql`, `macra-server/docs/eta-calibration.md`, `distance-eta.md`, `eta-design.md` | Backend | N/A (owner runs SQL on replica) |
| Batch 4 — Valhalla Hyderabad isodistance polygon on Admin map | DONE (live on VM) | `f1f2b69`, Admin `cc0ec42`; `macra-valhalla` healthy on VM | Backend + Admin | N/A (web verified) |
| Batch 5 — Typography (`Plus Jakarta Sans` / `Inter` + `PriceText`) | DONE | `Macra_User_App/src/theme/typeScale.js`, `batch5-typography.test.mjs` | App | Yes |
| Batch 6 — Maps & place search / pin stability | DONE | `batch6-map.test.mjs`, `batch9-invoice-search-pin.test.mjs` | Backend + App | Yes |
| Batch 7 — Admin Invoice settings (`InvoiceBusinessConfig`) & remaining Admin branding/APK | NOT STARTED | Pending | Admin | No |

## Live Default Behaviour Today (`ROAD_DISTANCE_COVERAGE_ENABLED=false`, `ROAD_DISTANCE_COVERAGE_SHADOW=true`)

- In `macra-server/src/modules/serviceability/service.js:175`:
  - `strictRoadDistance` defaults to `env.ROAD_DISTANCE_COVERAGE_ENABLED` (`false`).
  - Therefore, **live customer eligibility currently still takes the legacy branch**:
    1. Straight-line `haversineMeters <= radiusMeters` (`WITHIN_KITCHEN_RADIUS`) for configured kitchens, or `pointInPolygon` for unconfigured zones.
    2. Sorted by static zone `etaMinutes`, then `deliveryFee`.
    3. `logShadowDisagreement()` helper exists in `road-coverage.js` (zero PII, coords rounded to `<= 3` decimals), and the strict `evaluateRoadDistanceEligibility()` path runs immediately when `ROAD_DISTANCE_COVERAGE_ENABLED=true` (or when `strictRoadDistance: true` / `routeMatrixFn` is passed in tests).
  - Note: in `Macra_Backend/macra-server/src/modules/serviceability/service.js`, the old `applyRoadDistanceCheck()` 1.5x fail-open call block was **already removed** in `e758aba`! So today with `ENABLED=false`, configured kitchens match by `haversineMeters <= radiusMeters` (exact straight-line limit, **no** 1.5x inflation), and once `ROAD_DISTANCE_COVERAGE_ENABLED=true` is flipped on, they switch immediately to strict `TWO_WHEELER` `TRAFFIC_UNAWARE` road distance with retry + fail-closed!
