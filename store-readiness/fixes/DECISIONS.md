# DECISIONS — Dec-24 autonomous run

Newest last. Each line: decision, reason. Commit hashes are copied from `git log` output.

## Phase A — branches and truth

1. **Repos in scope:** Macra_Backend (macra-server, macra-userserver, macra-rider, macra-print-agent, deploy), Macra_User_App, Macra_Admin_Frontend (its own git repo under `frontends/`, not part of the monorepo). Kitchen module untouched (not named in the brief). `macra-valhalla` is not a folder; Valhalla lives in `macra-server/infra/valhalla`.
2. **Most batches were already on `origin/main`** before this run: backend B1–B7 (3127ea7 … 49727f8), app B0–B7 (4d05b38 … f9328cd). They were reviewed (A4) but not re-done.
3. **Backend `release/go-live`:** `git cherry -v feat/macra-dec24-fixes release/go-live` marks both commits `-` (8957cbf ≡ e758aba, 4725415 ≡ 36779c8: patch-identical). Left untouched; the branch itself is the backup. No reset.
4. **User app `release/go-live` 2337bda (cleanup) dropped:** it deletes `docs/baseline-screenshots/**` and `store-readiness/ios/screenshots/README.md` (both protected) and `scripts/tools/check-screenshots.js`, which `store-readiness/ios/*` references. Not cherry-picked.
5. **Admin `release/go-live` 3d14f82** (removes `tests/crop_sidebar.png`) not cherry-picked: `tests/` is protected; harmless to leave.
6. **Admin feature branch** was 3 commits behind `origin/main-test` (mobile UI fixes, coverage redesign). Merged `origin/main-test` into it (4655ae1, normal merge, no rewrite) so the feature branch never regresses them.
7. **Uncommitted `test-runner.js` deletion in the app working tree** was there before this run (not ours). Left as is, not committed.
8. **Which migrations are applied in production: not verifiable** without production access. DEPLOY.md lists all, all idempotent.

## Phase A4 — review fixes

9. **B3 deletion (blocker):** refuse deletion with 409 `ACTIVE_ORDER` while any order is `PENDING_PAYMENT … OUT_FOR_DELIVERY`; check is a new internal macra-server endpoint and fails closed (503) when unreachable. Repeat requests are no-ops. (ab7d360)
10. **B3 retention choice:** support tickets and issued invoices (`OrderInvoice.invoiceSnapshot`) are kept: invoices because CGST s.36 requires them unchanged; tickets for disputes. Contact details on orders, chat text, rider stop snapshots, push and Live Activity tokens, login attempts are removed. Final retention period: OWNER-INPUT (CA/lawyer).
11. **B3 not fixed (documented risk):** an access token stays valid up to 15 minutes after deletion (refresh tokens are revoked). Checking `deletedAt` on every request would add a database round trip (~250 ms Mumbai→Ohio) to every call; left for a later change.
12. **B2 body-size pink text (~130 sites):** not mass-recoloured in this run. A central rule in `AppText` would also recolour intentional pink links and prices; needs a design pass. Recorded as PARTIAL.
13. **B2 old hex values (#FF2B85 etc.) in ~80 places:** same reason, PARTIAL.
14. **Legal name in the desktop footer copyright line** is accepted (a copyright notice is legal text).
15. **B5 accessibility cap** `maxFontSizeMultiplier` 1.3 kept (prevents clipping); revisit with device testing.
16. **B6 map kill switch** `EXPO_PUBLIC_NATIVE_MAP` needs a new build (no `expo-updates`); doc corrected.

## Phase B

17. **B1 ETA settings, B2 invoice config:** already implemented (server: settings schema with min/max + audited `saveSettings`; Admin: Delivery time tab aa28df0/156096f, Invoice settings tab 04fba92 with server warnings; GST FY numbering 104aef3). No new code.
18. **B3 icon masters absent** → `scripts/make-brand-assets.mjs` committed, assets unchanged, OWNER-INPUT. Splash keeps the wordmark in the `expo-splash-screen` plugin; on Android 12+ a wide wordmark is masked to a circle — replace with the square mark when supplied.
19. **iPhone only (`supportsTablet: false`)** for v1.0: no iPad layouts or 13" screenshots tested. (019060a)
20. **Store review sign-in:** env-gated fixed OTP for one number (`REVIEW_LOGIN_PHONE` + `REVIEW_LOGIN_OTP`), off by default, all limits still apply. Reviewers cannot receive Indian SMS. (25868d6)
21. **Public `/account-deletion`** served by macra-server (static, no form). The privacy-policy URL for the stores still needs a page on macra.in (OWNER-INPUT).
22. **Privacy/Terms rewritten** from what the code does; Terms previously said COD is unavailable. Legal review OWNER-INPUT. (ff93236)
23. **`store-readiness/`** is excluded by this machine's `.git/info/exclude`, but its files are tracked; new files were added with `git add -f`.

## Phase C / D

24. **Deleted only Firebase** (client file + `firebase` dependency + `ENV.firebase`): every other candidate is referenced by README/docs/store-readiness. (ebe6043) See DELETED.md.
25. **`npm audit fix` without `--force`** in server, userserver, app, admin: lockfile-only changes. Remaining issues need majors (prisma 8, sharp 0.35, react-native-svg 10) — not done (Section 8: patch/minor only).
26. **Auto-deploy:** backend — none (manual `deploy/push-from-pc.ps1`, no `.github/workflows`); app — none (EAS builds by hand); admin — **yes**, Vercel Git integration deploys `main-test` to the test site (observed: test site served the pushed build within minutes).
27. **Merge rule applied:** app `feat` → `main-test` only if D1 is green; backend not merged because pre-existing rider test failures mean D1 is not all green; admin not merged (auto-deploys). See FINAL-REVIEW.md for the outcome.
28. **macra-server tests** run with `--maxWorkers=4`: the default 67 workers intermittently fail to start on this PC ("reading 'config'") under load.

## Phase B0 — P0 real-phone bugs (Dec 25, 2026)

29. **B0-1 Address mismatch root cause:** `macra-server` strictly requires `addressId` and snapshots `CommerceOrder.deliveryAddress`; it never substitutes a default address. The bug was frontend split-brain between `useLocationStore.deliveryLocation` (displayed on Home/Cart) and `useCustomerStore.selectedAddress` (submitted to `POST /orders`). Fixed: `location.js` and non-`fromAddressEdit` `location-pin.js` clear stale `selectedAddress`; `addresses.js` calls `setDeliveryFromSaved`; `cart.js` displays `selectedAddress` (never browsing location) and imports `Platform`; `home.js` gates `handleAddToCart` when `!isServiceable`. (`688af29`)
30. **B0-2 Duplicate/generic notifications & tray icon root cause:** (a) `_layout.js` scheduled local `sendAlert()` notifications from both Socket.IO and 20s inbox polling on top of remote FCM/Expo pushes with incompatible dedupe keys; (b) `macra-server` `notifyCustomer()` missed `return` after `enqueueOutbox()` so chat/admin notifications double-sent; (c) `_layout.js` fell back to `"Order update — Your order status updated"` for `PENDING_PAYMENT` and unmapped statuses; (d) `payments/service.js` sent `"Payment received"` while `_layout.js` sent `"Order confirmed"`; (e) `devicePushRegistration.js` skipped `DELETE /users/devices/:deviceId` after restart because `registeredDeviceId` was only in memory; (f) `app.json` pointed `expo-notifications.icon` at the wide horizontal `notification-wordmark.png`. Fixed across both repos. (`8cf0376`, `688af29`)
31. **B0-3 ETA mismatch & range root cause:** Home header (`18 min`) smoothed changes `<2 min` while `FloatingTrackerPill` (`19 min`) didn't; `listOrders`/`getOrderById` called `resolveLiveEtaForOrder` with `useRouteApi=false` (fallback zone math) while `trackOrder` used `useRouteApi=true` (real Google Routes); `formatEtaRange()` intentionally returned single numbers per Dec-24 decision. Reversed to true ranges (`"30–35 min"`) per Dec-25 master prompt; unified `listOrders`/`getOrderById` to `useRouteApi: true` for active orders (shared 30s–120s cache); passed `etaText` from Home header to `FloatingTrackerPill` and reset smoothing key when order/source changes. (`8cf0376`, `688af29`)
32. **B0-4 Android perf:** Live `adb` profiling not verifiable (no device attached). Fixed low-risk high-value items immediately (`AppText` `React.memo`, `freezeOnBlur: true`, Metro `inlineRequires: true`, Home poll `AppState` guard, deleted 6.2 MB dead Lottie JSONs) and recorded remaining WebView/Zustand/FlatList items in `perf.md`. (`688af29`, `a0b0a3b`)
