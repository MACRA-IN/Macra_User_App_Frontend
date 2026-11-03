# Authentication & Session Module — Macra Food

---

## 1. Overview & Capabilities

The Authentication module provides passwordless identity verification via Indian mobile phone numbers (+91) and OTP verification. It manages customer profile initialization, JWT bearer tokens, and route protection.

---

## 2. Architecture & Components

- **Screens**:
  - `src/app/login.js`: Mobile number entry (+91), validation, and OTP request.
  - `src/app/otp.js`: 4-digit OTP input with cell auto-advance, resend countdown, and verification.
  - `src/app/register.js`: First-time customer name and profile creation.
  - `src/app/welcome.js`: Onboarding splash introducing Macra value pillars.
- **State Store**: `src/store/useCustomerStore.js` (`setCustomer`, `logout`, `isAuthenticated`).
- **Route Guard**: `WebAuthSessionGuard` in `src/app/_layout.js`.
- **Repository**: `src/repositories/authRepository.js`.
- **API Service**: `src/services/api/authService.js`.

---

## 3. Web Session & Refresh Policy

1. **Initial Web URL Entry**:
   - When a user opens the web application root URL (`/` or direct route), `useCustomerStore` starts unauthenticated (`isAuthenticated: false, customer: null`).
   - `WebAuthSessionGuard` automatically routes unauthenticated visitors to `/login`.
2. **In-Memory Active Session**:
   - Once the customer enters their phone number and completes OTP verification, `setCustomer()` marks `isAuthenticated: true`.
   - The user transitions to `/home` and **stays inside** across all client-side navigation (`/catalogue`, `/product-details`, `/cart`, `/checkout`, `/orders`, `/profile`, etc.).
3. **Browser Refresh Behavior**:
   - When the user refreshes the browser page (F5 / reload at any route), the in-memory JavaScript environment resets.
   - `useCustomerStore` re-initializes to unauthenticated, and `WebAuthSessionGuard` immediately redirects the browser to `/login`, requiring re-authentication.

---

## 4. Business & Validation Rules

- **Phone Number Format**: 10 digits starting with Indian telecom prefixes.
- **OTP Verification**: 4-digit code (Development mode mock code: `1234`).
- **Guest Access**: Guest diner mode sets a temporary guest session (`isGuest: true`, `isAuthenticated: false`). Guests can freely browse the home menu and catalogue, but attempting to add dishes, checkout, or access profile routes immediately prompts login.
---

## 5. Creative Clean Nutrition Login UI & Footer Hierarchy

The login screen (`src/app/login.js`) features Macra's creative clean nutrition identity:

1. **Upper Section (Flex Hero Canvas)**:
   - **Gourmet Protein Bowl Photography**: Full-bleed portrait image (`assets/food-auth-gourmet.jpg`) showcasing a chef using precision culinary tweezers to garnish a hot, steaming macro protein bowl (grilled chicken, fanned avocado, edamame, quinoa, charred tomatoes, microgreens) on dark slate with moody golden accent lighting.
   - **Top Navigation Bar**:
     - Brand logo (`macra` in bold typography with vector sparkle `AppIcon name="sparkles"`).
     - Kitchen subtitle (`dedicated clean cloud kitchens` in bright yellow `#FFE500`).
     - Floating frosted capsule **Skip button** (`rgba(0,0,0,0.42)` with thin translucent border) allowing immediate guest browsing on the home dashboard.
   - **Center Display Slogan**:
     - Bold uppercase display: **CLEAN EATING. FROM OUR** (`#FFE500`, 34px font, heavy weight).
     - Cursive script font: ***dedicated kitchen*** (`fontStyle: 'italic'`, cursive family, 38px).
     - Emerald capsule badge: **IN 24 MINS** (`#059669` background with white bold text).

2. **Lower Section (Pinned Footer Bottom Sheet)**:
   - **Anchored Footer Sheet**: Pure white card with `borderTopLeftRadius: 32` and `borderTopRightRadius: 32`, anchored directly to the footer side of the viewport (`justifyContent: 'space-between'` with zero middle float or empty blank gap).
   - **Section Title**: "Log in with your number" in dark charcoal `#111827`.
   - **Phone Input Container**: Rounded container (`#F5F6F8`, `borderRadius: 14`) with `+91 - ` prefix and 10-digit number input.
   - **Helper Text**: "We'll send a verification code here".
   - **Full-Width Capsule CTA**: "Continue" button (`borderRadius: 26`) — disabled neutral grey (`#CBD5E1`) until 10 digits are entered, switching to Macra Midnight Navy (`#0B132B`).
   - **Account Creation Action**: "New to Macra Food? **Create an account**" leading to `/register`.
   - **Legal Disclaimer**: Centered Terms of Conditions and Privacy Policy links.

3. **Guest Protection & Route Guarding**:
   - Guests entering via **Skip** can browse `/home`, `/catalogue`, `/product-details`, `/categories`, `/search`, and `/favourites`.
   - **Adding Food**: Clicking "ADD" on any product card or "Add to Cart" on product details immediately prompts login (`/login`).
   - **Checkout**: Clicking "Proceed to Checkout" in the cart immediately prompts login (`/login`).
   - **User Profile**: Clicking the profile avatar in the header or accessing `/profile` routes immediately prompts login (`/login`).
   - **WebAuthSessionGuard**: In `_layout.js`, protected routes (`/checkout`, `/payment`, `/order-tracking`, `/profile`, `/settings`, `/orders`, `/addresses`) automatically redirect unauthenticated guests to `/login`.

3. **Lifecycle & Animation Progression on Refresh**:
   - On browser refresh or first URL entry, `WebAuthSessionGuard` checks `!window.__MACRA_SPLASH_SEEN__`.
   - The user is directed to the root splash screen (`/`) where the animated logo reveal and radiating brand halo play for 1.8 seconds.
   - Once complete, `window.__MACRA_SPLASH_SEEN__ = true` is set, smoothly transitioning the user into the Swish-style login screen.
   - Once authenticated or skipped to guest mode, the user stays logged in across client navigation.
   - Hitting browser refresh resets session state, seamlessly re-triggering the brand splash animation and login prompt.
