# DELETED — removals in the Dec-24 run

| What | Repo | Commit | Notes |
|---|---|---|---|
| `firebase` dependency, `src/services/firebase/firebaseClient.js`, `ENV.firebase` | Macra_User_App | ebe6043 | **Restored** in 0e36984 at the owner's request (needed for push notifications) |
| All `.md` files under any `docs/` folder (owner request, 25 Dec 2026) | Macra_Backend (26) | 3617d18 | Kept: README.md, CHANGELOG.md, DEPLOY.md, deploy/README.md, service READMEs |
| same | Macra_User_App (85) | 3f786fc | Kept: README.md, AGENTS.md, CHANGELOG.md, DEVICE-TEST.md, BACKEND_CONTRACT.md, PHASES-SUMMARY.md, store-readiness/** |
| same | Macra_Admin_Frontend (19) | 49768a6 | Kept: README.md, AGENTS.md, CHANGELOG.md |
| same | Macra_Kitchen_Module (18) | 5c8e2ef (new branch `feat/macra-dec24-fixes` from `main-test`) | Kept: README.md, AGENTS.md |
| `assets/Macra · Your healthy start.json` (5,535.9 KB) | Macra_User_App | a0b0a3b | `git grep -n -F "Macra · Your healthy start.json"` → 0 hits |
| `assets/Macra Food — Eat better, feel better.json` (723.4 KB) | Macra_User_App | a0b0a3b | `git grep -n -F "Macra Food — Eat better, feel better.json"` → 0 hits |

Proof for the docs removal: no test, script or app code reads them (`git grep -lE "docs/[A-Za-z0-9_./-]+\.md" -- '*.test.*' 'tests/*' 'test/*' 'scripts/*'` → no hits in any repo).
Any file can be brought back with `git checkout <commit>^ -- <path>`.
