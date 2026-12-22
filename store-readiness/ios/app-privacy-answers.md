# App Store Connect — App Privacy ("Nutrition Label") Draft

| Data Type | Collected | Linked to User | Used for Tracking | Purpose |
| --- | --- | --- | --- | --- |
| Name | Yes | Yes | No | App Functionality |
| Phone Number | Yes | Yes | No | App Functionality (OTP Login & Delivery) |
| Email Address | Optional | Yes | No | App Functionality |
| Physical Address | Yes | Yes | No | App Functionality (Delivery) |
| Precise Location | Yes | Yes | No | App Functionality (Coverage & Live Tracking) |
| Coarse Location | Yes | Yes | No | App Functionality (Nearest Kitchen) |
| Purchase History | Yes | Yes | No | App Functionality (Orders & Invoices) |
| Financial Info → Payment Info | Processed by Razorpay | Yes | No | App Functionality (Physical food order payment) |
| User ID | Yes | Yes | No | App Functionality |
| Device ID (Push Token) | Yes | Yes | No | App Functionality (Order Notifications) |
| Photos or Videos | Optional | Yes | No | App Functionality (support ticket attachments) |
| Customer Support | Optional | Yes | No | App Functionality (support tickets) |
| Other User Content | Optional | Yes | No | App Functionality (chat messages with the delivery rider) |

- **Purposes:** Apple's purposes are App Functionality, Analytics, Product Personalization, Developer Advertising, Third-Party Advertising and Other. Customer support counts as App Functionality, so every row above uses it.
- **Manifest:** the same 13 data types are declared in `app.json` → `expo.ios.privacyManifests` (`NSPrivacyCollectedDataTypes`). Keep the two in step.

- **Tracking:** `No` (`NSPrivacyTracking: false`). No IDFA, no ad networks, no ATT prompt required.
- **Account Deletion:** In-app 3-step flow (`Profile → Delete Account`). External web URL still required.
