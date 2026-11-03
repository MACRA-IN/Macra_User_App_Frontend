# Customer Profile & Preferences — Macra Food

## 1. Overview
Manages customer personal details, dietary preferences, and communication preferences. Designed with modern Swiggy/Zomato UX benchmarks for both guests and authenticated members.

## 2. Guest vs. Member Behavior
- **Guest Diners**: When opening the Profile screen (`/profile`) without logging in, the user is **never redirected away** to a standalone login page. All profile sections (automatic kitchen assignment, past orders, saved addresses, notification preferences, help & support, terms and privacy) remain fully visible and structured.
- **Top Card State**:
  - *Guest*: Displays **"Your Profile"** with an invitation to log in or sign up, plus a prominent **"Log In / Sign Up"** CTA button. Tapping opens an in-context sliding **Login Bottom Sheet Modal** (phone input + 4-digit verification code), logging in the user seamlessly in place.
  - *Member*: Displays user initial avatar, customer name, verified phone number, email address, active fitness goal badge (`GOAL: High Protein Nutrition`), and 1-tap **"Edit Profile"** navigation.
- **Protected Actions**: Tapping "My Orders" or "Saved Addresses" as a guest triggers the in-context Auth Sheet rather than kicking the user away from their browsing context.

## 3. Data Fields
- Name, Email, Primary Phone Number (immutable).
- Dietary Preference defaults (`High Protein Nutrition`, `Keto & Low Carb`, `Pure Veg`).
- Push & SMS notification toggles (`/notification-preferences`).
- Automatic Kitchen Hub Assignment display (`Madhapur Hub`).
- Account deactivation & session termination with confirmation modal.
