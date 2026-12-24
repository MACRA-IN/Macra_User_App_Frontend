# FINAL REVIEW — Dec-24 run

Checks marked "ran" were run in this session; everything else says "not verified".
Commit hashes come from `git log`. B = Macra_Backend, A = Macra_User_App, AD = Macra_Admin_Frontend.

The owner's numbered list of 15 items is not in the repository. Only items 3, 4 and 12 are named, in `batch-4-report.md`. The table below covers those 3 items and every batch.

| Item / batch | Status | Commits (this run in **bold**) | Tests (ran) | Verify on device |
|---|---|---|---|---|
| B0 baseline, splash, assets | PARTIAL (icon master OWNER-INPUT) | A 4d05b38, b54718f, c32dc4a, **019060a**, **c974abb** | expo-doctor 20/20 | splash on Android 12+ (wide wordmark is cut to a circle) |
| B1 30-day sliding session, replay grace, lost-response recovery | DONE (earlier) | B 3127ea7, 56d2b04, 4e0d83a, a509225; A b4516e0, b82c045, c3838a4 | userserver 87 + 11 | DEVICE-TEST 2–5 |
| B2 brand, name, email, legal | PARTIAL | earlier: B 54eff7c; A c558dc4, 892c460, 4ba3f5b, 4813568. This run: **B e571c9c** (KOT + invoice default), **A ff93236** (legal text, contrast tokens) | A 78, B 370 | colours (DEVICE-TEST 14). Open: about 130 body-size pink texts, about 80 old hex values (DECISIONS 12–13) |
| B3 keyboard, safe area, Account Settings, deletion + anonymisation | DONE, with 1 documented risk | earlier: B 6625823 … 6374cb0; A 269cc0c, 29b163d. This run: **B ab7d360** (active-order 409, idempotent, more PII scrubbed, 30 s tx), **B b3c65fb** (`RIDER_API_URL`) | B 370, userserver 87 + 11, rider 38 of 40 (2 failures existed before) | DEVICE-TEST 6, 7, 12, 13. Risk: an access token stays valid up to 15 min after deletion |
| Item 3: ETA as a range | DONE (earlier) | B b5b1cb3, d986ef9; A 155bde3 | — | DEVICE-TEST 9 |
| Item 4: road-distance coverage + shadow mode | PARTIAL (flag off by design) | B 954188c, e758aba, 36779c8, **4775fff** (shadow check now actually runs, plus summarizer) | B 370 | read the shadow logs for 3 days, then flip the flag (DEPLOY 7) |
| Item 12: closed kitchen | DONE (earlier) | B 6291247, f9dac32; A 078f810 | — | DEVICE-TEST 8 |
| B4a/B4b ETA engine, dispatch, Admin Delivery time tab (B1 of the brief) | DONE | B b5b1cb3, 6d5b01e, 873f4c3, ead778b; AD aa28df0, 4b715f3, 156096f | AD 53 | Admin → Settings → Delivery time |
| B5 typography | DONE + fixes | A 30820ea … e25e9d4, **eb109f4** | A 78, Android + iOS export | DEVICE-TEST 1, 14, 17 |
| B6 map | DONE + fixes | A a6d01bd, c8aaf1f, **9777b1c** | A 78 | DEVICE-TEST 10, 11 |
| B7 GST invoices, Admin invoice config (B2 of the brief) | DONE; GSTIN etc. OWNER-INPUT | B 104aef3, 93a808c; AD 04fba92 | B 370 | download an invoice after placing an order |
| Brief B3: icon/splash pipeline | PARTIAL (OWNER-INPUT masters) | A **019060a** | script run with synthetic masters (scratch copy) | — |
| Brief B4: store gates and listings | PARTIAL (assets, URLs, accounts are OWNER-INPUT) | A **338f494**, **019060a**; B **25868d6** (review sign-in), **972606a** (`/account-deletion`) | store text check ran | merged manifest / 16 KB check after the first EAS build |
| Brief B5: quality | DONE | A **d237e77**, **eb109f4** | — | — |
| Brief C: deletions | DONE (Firebase only) | A **ebe6043** | after deletion: A 78, both exports, doctor | — |
| D1: verification | GREEN except 2 rider test files that failed before | B **7c3d261**, A **d00cc58**, AD **3173823** (`audit fix`) | see below | — |

## D1 results (ran)

| Repo / service | Result |
|---|---|
| macra-server | vitest (`--maxWorkers=4`): 69 files passed, 1 skipped; 370 tests passed, 6 skipped. `prisma validate` OK. |
| macra-userserver | `npm test` 87/87; `node --test test/*.test.js` 11/11. `prisma validate` OK. |
| macra-rider | vitest 38/40. `admin-multi-order-assign.test.js` (2 tests) fails on the unchanged code too, and `internal-raiders.test.js` fails to load, also before this run. `prisma validate` OK. |
| Macra_User_App | `npm test` 78/78. `expo-doctor` 20/20. `expo export` android + ios OK (Hermes `.hbc`, 8.3 MB each). No ESLint config (`npx expo lint` would scaffold one and rewrite the lockfile, so not run). `tsc` not applicable (JS project). |
| Macra_Admin_Frontend | vitest 53/53; `npm run export` OK. ESLint 10 has no config (not run, was already like this). |
| `prisma migrate diff` | not run: it needs a shadow database. |
| npm audit (prod) | After `audit fix`: server 5 high (prisma 8 / sharp 0.35 majors), userserver 4 high (prisma 8), app 2 high + 7 moderate (react-native-svg major, css-select/domutils via svg), admin 5 moderate, rider 0. Majors not applied (Section 8). |
| Secret scan (regex; gitleaks not installed) | New diffs since `origin/main-test`: no hits in any repo. Tracked tree: Firebase **web** API key in A `eas.json` and `.env.example`, and in AD `src/config/firebase.js` and `public/firebase-messaging-sw.js`. These are public identifiers but must be restricted (DEPLOY 3). The A hardcoded copy in `src/config/env.js` was removed in ebe6043; it stays in git history (history not rewritten). |
