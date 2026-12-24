# Changelog — Macra_User_App

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), newest first.

## [Unreleased] — 2026-12-24 (`feat/macra-dec24-fixes`, tag `macra-dec24-ready`)

### Added
- Real Privacy Policy and Terms of Use (shared `LegalDocument` component), matching the app's data practices and COD.
- `scripts/make-brand-assets.mjs` (icon/splash/favicon from `assets/brand/` masters) and `scripts/tools/check-store-text.mjs`.
- Store listing drafts in `store-readiness/store-listing/`, `DEVICE-TEST.md`.

### Changed
- Location picker saves the point under the pin (Android map padding removed); Confirm disabled while dragging / resolving.
- Root layout: font loading cannot block start-up for more than 4 s; notification taps on cold start wait for the navigator.
- Payment-success and welcome headings are extra-bold again.
- iPhone only for v1.0 (`supportsTablet: false`).
- `success` and `carbs` colours darkened to meet 4.5:1 contrast.
- Notification logs no longer print titles or payloads in release builds.
- Top-level `expo.splash` removed (SDK 58 schema); the splash-screen plugin keeps the same image.

### Removed
- Unused Firebase client, the `firebase` dependency and its hardcoded config fallback.
