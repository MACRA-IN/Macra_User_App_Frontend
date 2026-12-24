# App Store "App Privacy" — draft answers (MACRA)

Matches `app.json ios.privacyManifests` and `src/app/privacy.js` (24 Dec 2026). Older draft: `store-readiness/ios/app-privacy-answers.md`.

- **Tracking:** No. No data is used to track users across other companies' apps or websites; no ad or analytics SDK; `NSPrivacyTracking: false`.
- **Data linked to the user** (all for **App Functionality** only; none for third-party advertising, developer advertising, analytics or product personalization):

| Category | Types |
|---|---|
| Contact Info | Name, Email Address, Phone Number, Physical Address |
| Location | Precise Location, Coarse Location |
| Purchases | Purchase History |
| Financial Info | Payment Info (payment status/reference only; card data stays with Razorpay) |
| User Content | Photos or Videos (support ticket photo), Customer Support, Other User Content (rider chat) |
| Identifiers | User ID, Device ID (push token) |

- **Data not linked / not collected:** Health & Fitness, Sensitive Info, Contacts, Browsing History, Search History (address searches are sent to Google Places but not stored by us against the account), Usage Data, Diagnostics.
- **Account deletion:** in app, Profile → Account Settings → Delete Account (Guideline 5.1.1(v)).
