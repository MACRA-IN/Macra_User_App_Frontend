# Google Play Data safety — draft answers (MACRA)

Based on the code on `feat/macra-dec24-fixes` (24 Dec 2026). Keep in step with `src/app/privacy.js`.

**Overview answers**
- Does the app collect or share user data? **Yes, collects.** Shared with third parties as defined by Play? **No** — Razorpay, the SMS provider, Google Maps Platform and cloud hosting act as service providers on our behalf (Play does not count service providers as "sharing"). Delivery partners and kitchens are part of the service.
- Is all data encrypted in transit? **Yes** (HTTPS only; `usesCleartextTraffic` not enabled).
- Can users request deletion? **Yes** — in app (Profile → Account Settings → Delete Account) and at `https://<api-host>/account-deletion`.
- Committed to Play Families policy? **No** (not for children).
- Independent security review? **No.**

| Data type (Play) | Collected | Optional? | Purpose | Notes |
|---|---|---|---|---|
| Name | Yes | Required for orders | App functionality, Account management | Recipient name on orders |
| Email address | Yes | Optional | Account management | Profile field |
| Phone number | Yes | Required | Account management, App functionality | OTP sign-in; given to the delivery partner for the order |
| Address (Personal info → Address) | Yes | Required for delivery | App functionality | Saved addresses |
| Other personal info (date of birth, gender) | Yes | Optional | Personalization | Profile fields |
| Approximate location | Yes | Optional | App functionality | Only while in use |
| Precise location | Yes | Optional | App functionality | Address pin, coverage check; not in background |
| Purchase history | Yes | Required | App functionality | Orders, invoices |
| Financial info → Payment info | No (by us) | — | — | Card/UPI details entered in Razorpay's checkout, never sent to MACRA servers. We store payment status and reference IDs only |
| Messages → Other in-app messages | Yes | Optional | App functionality, Customer support | Support tickets and rider chat |
| Photos | Yes | Optional | Customer support | Photo attached to a support ticket |
| App activity → App interactions | No | — | — | No analytics SDK |
| App info and performance → Crash logs / Diagnostics | No | — | — | No crash SDK |
| Device or other IDs | Yes | Required | App functionality | Push notification token |

Not collected: health and fitness data, contacts, calendar, files, audio, web browsing, SMS, call logs, advertising ID (no ads SDK).
