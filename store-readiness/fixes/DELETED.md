# DELETED — files and dependencies removed in the Dec-24 run

Policy: tracked, zero references repo-wide, exports + tests pass after deletion, not protected. One commit per removal.

| Path / package | Repo | Commit | Proof |
|---|---|---|---|
| `src/services/firebase/firebaseClient.js` | Macra_User_App | ebe6043 | `git grep -n -E "services/firebase\|firebase/app\|from 'firebase'\|getFirestore\|initializeApp" -- . ':!package-lock.json'` → hits only inside the file itself; `git grep -l -F firebaseClient` → 0 files |
| `firebase` (npm dependency, 339 packages incl. transitive) | Macra_User_App | ebe6043 | same search; `npm uninstall firebase`; after: `npm test` 78/78, `expo export` android + ios OK, `expo-doctor` 20/20 |
| `ENV.firebase` block in `src/config/env.js` (held a hardcoded Firebase web key fallback) | Macra_User_App | ebe6043 | `git grep -n "ENV.firebase"` → only `firebaseClient.js` |

## Candidates kept (a reference exists, so not deleted)

| Candidate | Reference found |
|---|---|
| `assets/Macra Food — Eat better, feel better.json` | `README.md` (and `assets/macra-eatbetter-lottie.json` name) |
| `generate-verified-screenshots.js` | `README.md`, `docs/REDESIGN-IMPLEMENTATION-REPORT.md`, `docs/testing/BUILD-AND-EXPORT-VERIFICATION.md` |
| `screenshots/*.png` | `README.md` screenshot table |
| `scripts/tools/check-screenshots.js` | `store-readiness/ios/fix-report.md`, `store-readiness/ios/screenshots/README.md` |
| `docs/baseline-screenshots/**` | protected (`docs/**`) |

`npx depcheck` / `knip` were not run (would need a network install); only the Firebase dependency was verified by hand.
