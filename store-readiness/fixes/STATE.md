# STATE — Dec-24 autonomous run

Read this file and DECISIONS.md first after a context reset. The raw Phase A1 git output is in `STATE-A1.txt`, captured at the start of the run.

## Checklist

- [x] A1 git truth captured (STATE-A1.txt)
- [x] A2 migrations listed (DEPLOY.md §2). Which ones are applied in production: not verifiable
- [x] A3 branches normalised (DECISIONS 3–6)
- [x] A4 independent reviews of B2/B3/B5/B6 done and real findings fixed (open ones in DECISIONS 11–16)
- [x] A5 shadow logging wired, plus the summarizer
- [x] B0-1 address mismatch fixed (688af29) — Cart shows selectedAddress; stale selectedAddress cleared on GPS/pin pick; Home blocks add-to-cart when non-serviceable
- [x] B0-2 duplicate/generic notifications & tray icon fixed (8cf0376, 688af29) — single native push channel, notifyCustomer double-send fixed, PENDING_PAYMENT ignored, confirmed copy merged, monochrome tray icon, logout deviceId cleanup
- [x] B0-3 ETA mismatch & range fixed (8cf0376, 688af29) — listOrders/getOrderById use cached route API, formatEtaRange returns "lo–hi min", Home passes etaText to FloatingTrackerPill
- [x] B0-4 perf quick wins done (688af29, a0b0a3b); WebView/Zustand/FlatList follow-ups + adb status in perf.md
- [x] B1 ETA settings (already done) / B2 invoice config (already done)
- [x] B3 asset script (masters are OWNER-INPUT)
- [x] B4 store gates, listings, legal pages, review sign-in, /account-deletion
- [x] B5 quality pass
- [x] C deletions (DELETED.md — incl. 2 dead Lottie JSONs, 6.2 MB)
- [x] D1 verification (FINAL-REVIEW.md; Dec 25 tests: User App 82/82, macra-server 371/371, macra-userserver 87/87)
- [x] D2 FINAL-REVIEW.md
- [x] D3 pushed feat/macra-dec24-fixes in all 3 repos. App main-test fast-forwarded f9328cd..54f7d48 (D1 green, no auto-deploy). Backend not merged: 2 rider test files failed before this run, so D1 is not all green. Admin not merged: Vercel auto-deploys main-test. Tag macra-dec24-ready: B 28801fc, A 54f7d48, AD 7cb8822.
- [x] D4 DEPLOY.md (Macra_Backend root)
- [x] D5 DEVICE-TEST.md (app root)

## git log at the time of writing (real output)

Macra_Backend (feat/macra-dec24-fixes):
    b3c65fb fix(deploy): A4/B3 set RIDER_API_URL so account deletion reaches macra-rider
    7c3d261 chore(deps): D1 npm audit fix (semver-compatible only, no --force)
    972606a feat(privacy): B4 public /account-deletion page for Play and App Store
    25868d6 feat(auth): B4 env-gated store-review sign-in number (off by default)
    e571c9c fix(brand): A4/B2 KOT and invoice brand default MACRA; invoices default to support@macra.in
    ab7d360 fix(privacy): A4/B3 block deletion during active orders; scrub remaining PII
    4775fff fix(serviceability): A5 actually run the road-distance shadow comparison
    36779c8 fix(serviceability,eta): add retry, 150m buffer, 24h 5-decimal cache, shadow flag, payment re-check, and ETA floor log
    e758aba fix(serviceability,eta): enforce strict TRAFFIC_UNAWARE road distance, fail-closed, and guard ETA against NaN
    f1f2b69 chore(valhalla): attach container to root_default network
    954188c feat(coverage): add strict TWO_WHEELER route check, DarkStore sync, and Valhalla isodistance service
    e2058d0 feat(serviceability): add TWO_WHEELER Compute Route Matrix and road-distance eligibility foundation

Macra_User_App (feat/macra-dec24-fixes):
    d00cc58 chore(deps): D1 npm audit fix (semver-compatible only, no --force)
    c974abb fix(config): D1 drop top-level expo.splash rejected by the SDK 58 schema (expo-doctor 20/20)
    ebe6043 chore: remove unused Firebase client and firebase dependency
    d237e77 fix(privacy): B5 do not log notification titles or payloads in release builds
    338f494 docs(store): B4 Play and App Store listing drafts, data safety, app privacy, review notes
    019060a chore(store): B3/B4 brand-asset generator; iPhone-only for v1.0 (IOS-08)
    ff93236 fix(legal): B4/A4-B2 real Privacy Policy and Terms (COD, processors, deletion); AA-contrast tokens
    eb109f4 fix(type): A4/B5 heavy headings again, font-load timeout, queue cold-start notification taps
    9777b1c fix(map): A4/B6 save the point under the pin; block Confirm until the new point resolves
    f9328cd fix(ui): fix category title clipping, status bar, OTP digit boxes, and dietary badge guard
    c32dc4a fix(splash): set top-level expo.splash to macra-wordmark.png for bundling/download screen
    dee0fb9 fix(location): use macra-wordmark.png in ComingSoon view and add unavailable/retry state

Macra_Admin_Frontend (feat/macra-dec24-fixes):
    3173823 chore(deps): D1 npm audit fix (semver-compatible only, no --force)
    4655ae1 Merge remote-tracking branch 'origin/main-test' into feat/macra-dec24-fixes
    cc0ec42 fix(admin-ui): keep in-form Cancel/Save row pinned in modals on touch screens
    8575d17 feat(coverage): redesign Delivery coverage page with interactive map, Valhalla polygon, and Test Address
    2664756 fix(mobile-ui): readable Admin PWA on phones
    156096f feat(settings): delivery time owner formula fields
    4b715f3 feat(settings): road-distance limit for delivery area; queue setting is now a fallback

## Next for a later session

Device tests (DEVICE-TEST.md). Then the OWNER-INPUT items in FINAL-REVIEW and DECISIONS. Then the B2 colour pass (about 130 body-size pink texts, about 80 old hex values). Then checking `deletedAt` on authenticated writes.
