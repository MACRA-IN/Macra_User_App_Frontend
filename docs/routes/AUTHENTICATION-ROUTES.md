# Authentication & Onboarding Routes — Macra Food

## 1. Route Specifications

### 1.1 `/index` (`src/app/index.js`)
- **Purpose**: Cold-start splash screen and session routing gatekeeper.
- **Behavior**:
  - Initializes `AsyncStorage` and checks for an active `@macra_auth_token`.
  - If token is present: Validates session and redirects to `/home`.
  - If token is absent: Redirects first-time visitors to `/onboarding` or returning guests to `/home`.

### 1.2 `/onboarding` (`src/app/onboarding.js`)
- **Purpose**: Brand introduction carousel highlighting fresh ingredients, cloud kitchens, and swift delivery.
- **UI Elements**: 3-slide visual carousel with pagination dots, "Skip" button, and "Get Started" CTA leading to `/login`.

### 1.3 `/login` (`src/app/login.js`)
- **Purpose**: Mobile number collection for passwordless authentication.
- **Validation**: Strict 10-digit Indian phone number regex (`^[6-9]\d{9}$`).
- **Submission**: Dispatches `authRepository.sendOtp(phone)` and pushes to `/otp-verification?phone=...`.

### 1.4 `/otp-verification` (`src/app/otp-verification.js`)
- **Purpose**: 6-digit One-Time Password verification.
- **UI Elements**: 6 segmented numeric input fields with auto-focus shifting, resend countdown timer (30s), and "Verify & Proceed" CTA.
- **Completion**: On verification, persists token via `useCustomerStore.setAuth(user, token)` and transitions to `/find-neighbourhood`.
